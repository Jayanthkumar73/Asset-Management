const express = require("express");
const { createContact } = require("../services/contactService");
const { sendError } = require("../middleware/security");

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toTrimmedString = (value) => (typeof value === "string" ? value.trim() : "");

router.post("/", async (req, res) => {
  try {
    const name = toTrimmedString(req.body?.name);
    const email = toTrimmedString(req.body?.email);
    const address = toTrimmedString(req.body?.address);
    const helpRequest = toTrimmedString(req.body?.helpRequest);

    if (!name || name.length > 120) {
      return res.status(400).json({ error: "Valid name is required (max 120 characters)" });
    }
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "A valid email address is required" });
    }
    if (!address || address.length > 500) {
      return res.status(400).json({ error: "Valid address is required (max 500 characters)" });
    }
    if (!helpRequest || helpRequest.length > 2000) {
      return res.status(400).json({ error: "Valid helpRequest is required (max 2000 characters)" });
    }

    const result = await createContact(name, email, address, helpRequest);

    if (result.success) {
      return res.status(201).json({ message: result.message });
    }

    return res.status(500).json({ error: result.error || "Failed to submit contact request" });
  } catch (error) {
    return sendError(res, error, "Server error");
  }
});

module.exports = router;
