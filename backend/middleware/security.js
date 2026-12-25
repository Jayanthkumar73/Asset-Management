const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  next();
};

const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later.",
} = {}) => {
  const hits = new Map();

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs);

  if (typeof cleanupInterval.unref === "function") {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    let entry = hits.get(ip);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((entry.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: message,
        retryAfter: retryAfterSeconds,
      });
    }

    next();
  };
};

const escapeHtml = (str) => {
  if (str === null || str === undefined) {
    return "";
  }
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const sendError = (res, err, fallbackMessage = "Internal server error") => {
  if (!err) {
    return res.status(500).json({ error: fallbackMessage });
  }

  const isProd = process.env.NODE_ENV === "production";

  if (err.name === "ValidationError") {
    const details = Object.values(err.errors || {})
      .map((e) => e.message)
      .filter(Boolean);
    return res.status(400).json({
      error: "Validation failed",
      ...(details.length > 0 ? { details } : {}),
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ error: "Invalid identifier or field value" });
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: "Duplicate record already exists" });
  }

  if (
    err.status === 403 ||
    err.statusCode === 403 ||
    (typeof err.message === "string" &&
      err.message.toLowerCase().includes("not allowed by cors"))
  ) {
    return res.status(403).json({ error: "Origin not allowed by CORS" });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request payload too large" });
  }

  console.error("Server error:", err.name || "Error", err.message || err);

  return res.status(500).json({
    error: fallbackMessage,
    ...(!isProd && err.message ? { details: err.message } : {}),
  });
};

module.exports = {
  securityHeaders,
  createRateLimiter,
  escapeHtml,
  sendError,
};
