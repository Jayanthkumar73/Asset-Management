const express = require("express");
const {
  signToken,
  verifyToken,
  extractToken,
  verifyPassword,
  getCookieOptions,
} = require("../middleware/auth");
const { sendError } = require("../middleware/security");

const router = express.Router();
const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 hours

router.post("/login", (req, res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const jwtSecret = process.env.JWT_SECRET;
    const adminEmail = process.env.ADMIN_EMAIL;
    const storedPassword = process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD;

    if (!jwtSecret || !adminEmail || !storedPassword) {
      return res.status(503).json({
        error: "Authentication is not configured on the server",
      });
    }

    const normalizedAdminEmail = adminEmail.trim().toLowerCase();
    const emailMatches = email.toLowerCase() === normalizedAdminEmail;
    const passwordMatches = verifyPassword(password, storedPassword);

    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = { email: normalizedAdminEmail, role: "admin" };
    const token = signToken(user, TOKEN_TTL_SECONDS);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString();

    res.cookie("auth_token", token, getCookieOptions());
    return res.status(200).json({ token, user, expiresAt });
  } catch (error) {
    return sendError(res, error, "Login failed");
  }
});

router.post("/logout", (req, res) => {
  const { maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie("auth_token", clearOptions);
  return res.status(200).json({ message: "Logged out" });
});

router.get("/me", (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({
        error: "Authentication is not configured on the server",
      });
    }

    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ authenticated: false, error: "Not authenticated" });
    }

    let payload = null;
    try {
      payload = verifyToken(token);
    } catch {
      payload = null;
    }

    if (!payload) {
      return res.status(401).json({
        authenticated: false,
        error: "Invalid or expired token",
      });
    }

    const expiresAt =
      typeof payload.exp === "number" ? new Date(payload.exp * 1000).toISOString() : null;

    return res.status(200).json({
      authenticated: true,
      user: {
        email: payload.email,
        role: payload.role || "admin",
      },
      expiresAt,
    });
  } catch (error) {
    return sendError(res, error, "Failed to verify session");
  }
});

module.exports = router;
