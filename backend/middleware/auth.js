const crypto = require("crypto");

const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const AUTH_COOKIE_NAME = "auth_token";

const base64UrlEncode = (input) => {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
};

const base64UrlDecode = (str) => {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
};

const signToken = (payload, expiresInSeconds = DEFAULT_TOKEN_TTL_SECONDS) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    })
  );

  const signingInput = `${header}.${body}`;
  const signature = base64UrlEncode(
    crypto.createHmac("sha256", secret).update(signingInput).digest()
  );

  return `${signingInput}.${signature}`;
};

const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) {
    return null;
  }

  try {
    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", secret).update(signingInput).digest()
    );

    const expectedBuf = Buffer.from(expectedSig, "utf8");
    const actualBuf = Buffer.from(sigB64, "utf8");

    if (
      expectedBuf.length !== actualBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return null;
    }

    const header = JSON.parse(base64UrlDecode(headerB64));
    if (!header || header.alg !== "HS256") {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (!payload || typeof payload !== "object") {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

const parseCookies = (req) => {
  const header = req && req.headers ? req.headers.cookie : undefined;
  if (!header || typeof header !== "string") {
    return {};
  }

  return header.split(";").reduce((cookies, pair) => {
    const idx = pair.indexOf("=");
    if (idx === -1) {
      return cookies;
    }
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) {
      return cookies;
    }
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
    return cookies;
  }, {});
};

const extractToken = (req) => {
  const authHeader = req && req.headers ? req.headers.authorization : undefined;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) {
      return bearer;
    }
  }

  const cookies = parseCookies(req);
  if (cookies[AUTH_COOKIE_NAME]) {
    return cookies[AUTH_COOKIE_NAME];
  }

  return null;
};

const verifyPassword = (password, storedHash) => {
  if (typeof password !== "string" || password.length === 0) {
    return false;
  }

  const hashToCheck = storedHash || process.env.ADMIN_PASSWORD_HASH;
  if (typeof hashToCheck === "string" && hashToCheck.includes(":")) {
    const parts = hashToCheck.split(":");
    if (parts.length !== 2) {
      return false;
    }
    const [salt, keyHex] = parts;
    if (!salt || !keyHex) {
      return false;
    }
    try {
      const storedBuf = Buffer.from(keyHex, "hex");
      if (storedBuf.length === 0) {
        return false;
      }
      const derivedBuf = crypto.scryptSync(password, salt, storedBuf.length);
      return (
        derivedBuf.length === storedBuf.length &&
        crypto.timingSafeEqual(derivedBuf, storedBuf)
      );
    } catch {
      return false;
    }
  }

  const plainAdminPassword = process.env.ADMIN_PASSWORD;
  if (typeof plainAdminPassword === "string" && plainAdminPassword.length > 0) {
    const inputDigest = crypto.createHash("sha256").update(password).digest();
    const targetDigest = crypto
      .createHash("sha256")
      .update(plainAdminPassword)
      .digest();
    return crypto.timingSafeEqual(inputDigest, targetDigest);
  }

  return false;
};

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
    maxAge: 1000 * 60 * 60 * 12,
  };
};

const requireAuth = (req, res, next) => {
  if (!process.env.JWT_SECRET) {
    return res
      .status(503)
      .json({ error: "Authentication service is not configured" });
  }

  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = payload;
  next();
};

module.exports = {
  signToken,
  verifyToken,
  parseCookies,
  extractToken,
  verifyPassword,
  getCookieOptions,
  requireAuth,
};
