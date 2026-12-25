const nodemailer = require("nodemailer");
const { escapeHtml } = require("../middleware/security");

let transporter = null;

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });

  return transporter;
};

const createContact = async (name, email, address, helpRequest) => {
  try {
    const mailTransporter = getTransporter();
    if (!mailTransporter) {
      console.error("Email service is not configured (missing GMAIL_USER/GMAIL_PASS)");
      return { success: false, error: "Email service is unavailable" };
    }

    const fromAddress = process.env.GMAIL_USER;
    const recipient = process.env.ADMIN_NOTIFY_EMAIL || fromAddress;

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeAddress = escapeHtml(address);
    const safeHelpRequest = escapeHtml(helpRequest);

    const mailOptions = {
      from: fromAddress,
      to: recipient,
      replyTo: email,
      subject: "New Support Request - Asset Management",
      text: [
        "A new contact/support request has been submitted.",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Address: ${address}`,
        "",
        "Message:",
        String(helpRequest),
      ].join("\n"),
      html: [
        "<h2>New Support Request</h2>",
        `<p><strong>Name:</strong> ${safeName}</p>`,
        `<p><strong>Email:</strong> ${safeEmail}</p>`,
        `<p><strong>Address:</strong> ${safeAddress}</p>`,
        "<p><strong>Message:</strong></p>",
        `<p>${safeHelpRequest.replace(/\r?\n/g, "<br />")}</p>`,
      ].join("\n"),
    };

    await mailTransporter.sendMail(mailOptions);
    return { success: true, message: "Email sent successfully" };
  } catch (error) {
    console.error("Error sending contact email:", error.message || "Unknown error");
    return { success: false, error: "Failed to send email" };
  }
};

module.exports = { createContact };
