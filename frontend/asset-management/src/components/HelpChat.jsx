import React, { useState, useRef, useEffect } from "react";

const getHelpfulReply = (message) => {
  const lower = message.toLowerCase();
  if (lower.includes("asset") || lower.includes("add")) {
    return "You can add or view assets from the Assets section in the navigation bar.";
  }
  if (lower.includes("dealer")) {
    return "You can manage dealer records from the Dealers page.";
  }
  if (lower.includes("repair") || lower.includes("maintenance")) {
    return "Head to the Maintenance page to log repairs or check asset service status.";
  }
  if (lower.includes("warranty")) {
    return "Upcoming warranty expirations are tracked on the Upcoming page.";
  }
  return "Thanks for reaching out! Our support team is happy to help—please share a bit more detail or use the Contact Sales form.";
};

const HelpChat = () => {
  const [chatMessages, setChatMessages] = useState([
    { id: "help-init", user: false, text: "How can I help you today?" },
  ]);
  const [userInput, setUserInput] = useState("");

  const nextIdRef = useRef(1);
  const timersRef = useRef([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
      timers.length = 0;
    };
  }, []);

  const handleSendMessage = () => {
    const trimmed = userInput.trim();
    if (trimmed === "") return;

    const userMsgId = `help-${nextIdRef.current++}`;
    setChatMessages((prev) => [
      ...prev,
      { id: userMsgId, user: true, text: trimmed },
    ]);
    setUserInput("");

    const botMsgId = `help-${nextIdRef.current++}`;
    const timerId = setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { id: botMsgId, user: false, text: getHelpfulReply(trimmed) },
      ]);
    }, 1000);
    timersRef.current.push(timerId);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="help-chatbox">
      <div className="chat-header">
        <h3>Help & Support Chat</h3>
      </div>
      <div className="chat-box">
        {chatMessages.map((message) => (
          <div key={message.id} className={message.user ? "user" : "bot"}>
            <p>{message.text}</p>
          </div>
        ))}
      </div>
      <div className="chat-input">
        <input
          type="text"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
        />
        <button onClick={handleSendMessage}>Send</button>
      </div>
    </div>
  );
};

export default HelpChat;
