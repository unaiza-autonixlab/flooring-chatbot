import { useState, useEffect, useRef } from "react";
import { QUESTIONS, scoreLead, getScoreDetails } from "./chatFlow";
import "./App.css";

const BOT_DELAY = 700;

function TypingIndicator() {
  return (
    <div className="message bot">
      <div className="avatar">A</div>
      <div className="bubble typing">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

function Message({ msg }) {
  return (
    <div className={`message ${msg.role}`}>
      {msg.role === "bot" && <div className="avatar">A</div>}
      <div className="bubble">{msg.text}</div>
      {msg.role === "user" && <div className="avatar user-avatar">You</div>}
    </div>
  );
}

function OptionsInput({ options, onSelect, disabled }) {
  return (
    <div className="options-grid">
      {options.map((opt) => (
        <button
          key={opt}
          className="option-btn"
          onClick={() => onSelect(opt)}
          disabled={disabled}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="summary-row">
      <span className="summary-label">{label}</span>
      <span className="summary-value">{value}</span>
    </div>
  );
}

function LeadSummary({ answers, score }) {
  const details = getScoreDetails(score, answers);
  return (
    <div
      className="summary-card"
      style={{ borderColor: details.border, background: details.bg }}
    >
      <div className="summary-header">
        <span
          className="score-badge"
          style={{
            background: details.bg,
            border: `1px solid ${details.border}`,
            color: details.color,
          }}
        >
          {details.emoji} {details.label}
        </span>
        <p className="score-note">{details.note}</p>
      </div>
      <div className="summary-grid">
        <SummaryRow label="Name" value={answers.name} />
        <SummaryRow label="Contact" value={answers.contact} />
        <SummaryRow label="Location" value={answers.location} />
        <SummaryRow label="Project" value={answers.projectType} />
        <SummaryRow label="Flooring" value={answers.floorType} />
        <SummaryRow label="Area" value={answers.sqft} />
        <SummaryRow label="Budget" value={answers.budget} />
        <SummaryRow label="Timeline" value={answers.timeline} />
      </div>
      <button className="restart-btn" onClick={() => window.location.reload()}>
        Start New Conversation
      </button>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [inputLocked, setInputLocked] = useState(true);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(null);
  const bottomRef = useRef(null);

  const currentQ = QUESTIONS[step];

  useEffect(() => {
    pushBotMessage(QUESTIONS[0].message);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, done]);

  function pushBotMessage(text) {
    setIsTyping(true);
    setInputLocked(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: "bot", text }]);
      setInputLocked(false);
    }, BOT_DELAY);
  }

  function handleAnswer(value) {
    const q = QUESTIONS[step];
    const newAnswers = { ...answers, [q.field]: value };
    setAnswers(newAnswers);
    setMessages((prev) => [...prev, { role: "user", text: value }]);
    setInputVal("");

    const nextStep = step + 1;

    if (nextStep >= QUESTIONS.length) {
      const finalScore = scoreLead(newAnswers);
      setScore(finalScore);
      const details = getScoreDetails(finalScore, newAnswers);
      pushBotMessage(
        `Thanks, ${newAnswers.name}! I've put together a summary of your project below. One of our flooring specialists will be in touch soon. ${details.emoji}`
      );
      setTimeout(() => setDone(true), BOT_DELAY + 500);
    } else {
      const nextQ = QUESTIONS[nextStep];
      const msg =
        typeof nextQ.message === "function"
          ? nextQ.message(newAnswers.name || value)
          : nextQ.message;
      pushBotMessage(msg);
      setStep(nextStep);
    }
  }

  function handleTextSubmit(e) {
    e.preventDefault();
    if (inputLocked || !inputVal.trim()) return;
    const q = QUESTIONS[step];
    if (q.validate && !q.validate(inputVal)) return;
    handleAnswer(inputVal.trim());
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span className="logo-text">FloorCraft</span>
          </div>
          <span className="header-tag">Free Instant Quote</span>
        </div>
      </header>

      <main className="chat-container">
        <div className="chat-window">
          {messages.map((m, i) => (
            <Message key={i} msg={m} />
          ))}
          {isTyping && <TypingIndicator />}
          {done && score && (
            <div className="summary-wrapper">
              <LeadSummary answers={answers} score={score} />
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {!done && (
          <div className="input-area">
            {currentQ?.inputType === "options" ? (
              <OptionsInput
                options={currentQ.options}
                onSelect={handleAnswer}
                disabled={inputLocked}
              />
            ) : (
              <form className="text-input-row" onSubmit={handleTextSubmit}>
                <input
                  className="text-input"
                  type="text"
                  placeholder={currentQ?.placeholder || "Type your answer..."}
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  disabled={inputLocked}
                  autoFocus
                />
                <button
                  type="submit"
                  className="send-btn"
                  disabled={inputLocked || !inputVal.trim()}
                >
                  ➜
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
