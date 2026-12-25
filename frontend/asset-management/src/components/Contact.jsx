import React, { useState, useRef, useEffect } from "react";
import { apiFetch } from "../lib/api";
import "./Contact.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getBotResponse = (message) => {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("price")) {
    return "Our pricing details can be found on the Pricing page.";
  } else if (lowerMessage.includes("hours")) {
    return "We are available Monday to Friday, 9 AM to 6 PM.";
  } else if (lowerMessage.includes("support")) {
    return "Our support team will get back to you shortly!";
  } else {
    return "I'm not sure, but I'm here to help! Can you elaborate?";
  }
};

const ContactUs = () => {
  const [formVisible, setFormVisible] = useState(false);
  const [helpChatVisible, setHelpChatVisible] = useState(false);
  const [showAboutUs, setShowAboutUs] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    address: "",
    helpRequest: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { id: "msg-init", user: false, text: "How can I help you today?" },
  ]);
  const [userInput, setUserInput] = useState("");

  const nextMsgIdRef = useRef(1);
  const timersRef = useRef([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.length = 0;
    };
  }, []);

  const toggleFormVisibility = () => {
    setFormVisible((prev) => !prev);
    setFormError(null);
  };

  const toggleHelpChat = () => {
    setHelpChatVisible((prev) => !prev);
  };

  const toggleAboutUs = () => {
    setShowAboutUs((prev) => !prev);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleUserInputChange = (e) => {
    setUserInput(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    setFormSuccess(null);

    const payload = {
      name: contactForm.name.trim(),
      email: contactForm.email.trim(),
      address: contactForm.address.trim(),
      helpRequest: contactForm.helpRequest.trim(),
    };

    if (!payload.name || !payload.email || !payload.address || !payload.helpRequest) {
      setFormError("Please fill out all required fields.");
      return;
    }

    if (!EMAIL_REGEX.test(payload.email)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch("/contacts", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setFormSuccess("Contact information submitted successfully!");
      setContactForm({
        name: "",
        email: "",
        address: "",
        helpRequest: "",
      });
      setFormVisible(false);
    } catch (error) {
      setFormError(error.message || "Error submitting form. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendMessage = () => {
    const trimmed = userInput.trim();
    if (trimmed === "") return;

    const userMsgId = `msg-${nextMsgIdRef.current++}`;
    setChatMessages((prev) => [
      ...prev,
      { id: userMsgId, user: true, text: trimmed },
    ]);
    setUserInput("");

    const botMsgId = `msg-${nextMsgIdRef.current++}`;
    const timerId = setTimeout(() => {
      const botResponse = getBotResponse(trimmed);
      setChatMessages((prev) => [
        ...prev,
        { id: botMsgId, user: false, text: botResponse },
      ]);
    }, 1000);
    timersRef.current.push(timerId);
  };

  const handleChatKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="contact-us-container">
      <header className="hero-section">
        <h1>Contact Us</h1>
        <p>Get in touch and let us know how we can help</p>
      </header>

      <div className="card-container">
        {/* Sales Card */}
        <div className="card">
          <div className="icon">
            <i className="fas fa-building"></i>
          </div>
          <h3>Sales</h3>
          <p>We'd love to talk about how we can work together.</p>
          <button className="card-button" onClick={toggleFormVisibility}>
            Contact Sales
          </button>
        </div>

        {/* Help & Support Card */}
        <div className="card">
          <div className="icon">
            <i className="fas fa-headset"></i>
          </div>
          <h3>Help & Support</h3>
          <p>We're here to help with any questions or code.</p>
          <button className="card-button" onClick={toggleHelpChat}>
            Get Support
          </button>
        </div>

        {/* Media & Press Card */}
        <div className="card">
          <div className="icon">
            <i className="fas fa-newspaper"></i>
          </div>
          <h3>Media & Press</h3>
          <p>Get company info, media resources, and more.</p>
          <button className="card-button" onClick={toggleAboutUs}>
            Visit Newsroom
          </button>
        </div>
      </div>

      {formSuccess && (
        <div className="contact-form-success" role="status">
          {formSuccess}
        </div>
      )}

      {/* Contact Form */}
      {formVisible && (
        <div className="contact-form">
          <h3>Contact Sales</h3>
          {formError && (
            <div className="contact-form-error" role="alert">
              {formError}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={contactForm.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={contactForm.email}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="address">Address</label>
              <input
                type="text"
                id="address"
                name="address"
                value={contactForm.address}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="helpRequest">Orders section?</label>
              <textarea
                id="helpRequest"
                name="helpRequest"
                value={contactForm.helpRequest}
                onChange={handleInputChange}
                required
              />
            </div>

            <button type="submit" className="submit-button" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </form>
        </div>
      )}

      {/* Help & Support Chat */}
      {helpChatVisible && (
        <div className="help-chatbox">
          <div className="chat-header">
            <h3>Help & Support Chat</h3>
            <button onClick={toggleHelpChat} className="close-chat">X</button>
          </div>
          <div className="chat-box">
            {chatMessages.map((message) => (
              <div
                key={message.id}
                className={`chat-message ${message.user ? "user" : "bot"}`}
              >
                <p>{message.text}</p>
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              type="text"
              value={userInput}
              onChange={handleUserInputChange}
              onKeyDown={handleChatKeyDown}
              placeholder="Type your message..."
            />
            <button onClick={handleSendMessage}>Send</button>
          </div>
        </div>
      )}

      {/* About Us Section */}
      {showAboutUs && (
        <div className="about-us">
          <h2>About Us</h2>
          <p>
            We are a leading company in the tech industry, providing innovative solutions to help businesses succeed.
            Founded in 2010, we have been serving clients worldwide with a commitment to excellence. Our team of experts
            is dedicated to creating high-quality products and services.
          </p>
          <h3>Company History</h3>
          <p>
            Our journey began in 2010 when we started with a small team of passionate individuals. Over the years, we
            have grown exponentially and established a global presence. Today, we continue to push the boundaries of
            technology to deliver cutting-edge solutions.
          </p>
          <h3>Our Assets</h3>
          <p>
            Our company prides itself on a wide range of technological assets, including state-of-the-art development
            platforms, highly skilled personnel, and partnerships with industry leaders.
          </p>
        </div>
      )}
    </div>
  );
};

export default ContactUs;
