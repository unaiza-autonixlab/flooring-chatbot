import { useState, useEffect, useRef } from "react";
import { QUESTIONS, scoreLead, getScoreDetails, getEstimate } from "./chatFlow";
import { fuzzyMatchOption } from "./nlp";
import "./App.css";

function typingDelay(text) {
  return Math.min(Math.max(text.length * 35, 500), 1800);
}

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

function OptionsInput({ options, onSelect, onFreeText, disabled }) {
  const [text, setText] = useState("");

  function handleFreeTextSubmit(e) {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onFreeText(text.trim());
    setText("");
  }

  return (
    <div className="options-input-wrapper">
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
      <form className="option-text-row" onSubmit={handleFreeTextSubmit}>
        <input
          className="option-text-input"
          type="text"
          placeholder="Or describe your situation..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
        <button
          type="submit"
          className="send-btn option-send"
          disabled={disabled || !text.trim()}
        >
          ➜
        </button>
      </form>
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
  const details  = getScoreDetails(score);
  const estimate = getEstimate(answers);
  return (
    <div
      className="summary-card"
      data-score={score}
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
        <SummaryRow label="Name"     value={answers.name} />
        <SummaryRow label="Contact"  value={answers.contact} />
        <SummaryRow label="Location" value={answers.location} />
        <SummaryRow label="Project"  value={answers.projectType} />
        {answers.floorType && answers.floorType !== "Existing flooring" && (
          <SummaryRow label="Flooring" value={answers.floorType} />
        )}
        <SummaryRow label="Area"     value={answers.sqft} />
        <SummaryRow label="Budget"   value={answers.budget} />
        <SummaryRow label="Timeline" value={answers.timeline} />
        {estimate && <SummaryRow label="Est. Range" value={estimate} />}
      </div>
      <button className="restart-btn" onClick={() => window.location.reload()}>
        Start New Conversation
      </button>
    </div>
  );
}

const CONFETTI_PIECES = Array.from({ length: 60 }, (_, i) => ({
  id: i,
  left: `${(i / 60) * 100}%`,
  color: ["#ef4444","#f59e0b","#10b981","#3b82f6","#8b5cf6","#ec4899","#f97316"][i % 7],
  delay: `${(i * 0.025) % 1.2}s`,
  width: `${6 + (i % 5) * 2}px`,
  height: `${8 + (i % 4) * 3}px`,
  duration: `${1.2 + (i % 5) * 0.25}s`,
}));

function Confetti() {
  return (
    <div className="confetti-container" aria-hidden="true">
      {CONFETTI_PIECES.map((p) => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            backgroundColor: p.color,
            width: p.width,
            height: p.height,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [messages, setMessages]       = useState([]);
  const [step, setStep]               = useState(0);
  const [answers, setAnswers]         = useState({});
  const [inputVal, setInputVal]       = useState("");
  const [isTyping, setIsTyping]       = useState(false);
  const [inputLocked, setInputLocked] = useState(true);
  const [done, setDone]               = useState(false);
  const [score, setScore]             = useState(null);
  const [inputError, setInputError]   = useState("");
  const bottomRef = useRef(null);

  const currentQ    = QUESTIONS[step];
  const progressPct = done ? 100 : Math.round((step / QUESTIONS.length) * 100);

  useEffect(() => {
    pushBotMessage(QUESTIONS[0].message);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, done]);

  function pushBotMessage(text, onDone) {
    const delay = typingDelay(text);
    setIsTyping(true);
    setInputLocked(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: "bot", text }]);
      if (onDone) {
        onDone();
      } else {
        setInputLocked(false);
      }
    }, delay);
  }

  // Returns the next step index, skipping questions whose skipIf condition is met,
  // and mutates newAnswers to pre-fill the skipped fields with their skipValue.
  function advanceStep(fromStep, newAnswers) {
    let next = fromStep + 1;
    while (next < QUESTIONS.length && QUESTIONS[next].skipIf?.(newAnswers)) {
      const skipped = QUESTIONS[next];
      if (skipped.skipValue !== undefined) {
        newAnswers[skipped.field] = skipped.skipValue;
      }
      next++;
    }
    return next;
  }

  function handleAnswer(displayValue, storedValue = displayValue) {
    const q = QUESTIONS[step];

    // Build updated answers, then resolve any skipped steps
    const newAnswers = { ...answers, [q.field]: storedValue };
    const nextStep   = advanceStep(step, newAnswers);

    setAnswers(newAnswers);
    setMessages((prev) => [...prev, { role: "user", text: displayValue }]);
    setInputVal("");
    setInputError("");

    // Determine the follow-up comment:
    // - Specific response for this value if defined
    // - Generic fallback only when the stored value isn't one of the question's own options
    //   (i.e. the user typed free text that wasn't fuzzy-matched to any option)
    const wasFreeText =
      q.inputType === "options" && !q.options?.includes(storedValue);
    const followUp =
      q.responses?.[storedValue] ??
      (wasFreeText ? "Got it — I'll make sure your specialist sees that." : null);

    if (nextStep >= QUESTIONS.length) {
      const finalScore = scoreLead(newAnswers);
      setScore(finalScore);
      const details = getScoreDetails(finalScore);
      const endMsg  = `Thanks, ${newAnswers.name}! I've put together a summary of your project below. One of our flooring specialists will be in touch soon. ${details.emoji}`;

      if (followUp) {
        pushBotMessage(followUp, () =>
          pushBotMessage(endMsg, () => setTimeout(() => setDone(true), 500))
        );
      } else {
        pushBotMessage(endMsg, () => setTimeout(() => setDone(true), 500));
      }
    } else {
      const nextQ = QUESTIONS[nextStep];
      const msg   =
        typeof nextQ.message === "function"
          ? nextQ.message(newAnswers.name || storedValue, newAnswers)
          : nextQ.message;

      if (followUp) {
        pushBotMessage(followUp, () => pushBotMessage(msg));
      } else {
        pushBotMessage(msg);
      }
      setStep(nextStep);
    }
  }

  function handleOptionFreeText(raw) {
    const q       = QUESTIONS[step];
    const matched = fuzzyMatchOption(raw, q.options);
    handleAnswer(raw, matched ?? raw);
  }

  function handleTextSubmit(e) {
    e.preventDefault();
    if (inputLocked || !inputVal.trim()) return;
    const q   = QUESTIONS[step];
    const raw = inputVal.trim();
    if (q.validate && !q.validate(raw)) {
      if (q.fallbackMessage) {
        setMessages((prev) => [...prev, { role: "user", text: raw }]);
        setInputVal("");
        pushBotMessage(q.fallbackMessage);
      } else {
        setInputError(q.errorMessage || "Please check your input and try again.");
      }
      return;
    }
    setInputError("");
    const processed = q.extract ? q.extract(raw) : raw;
    handleAnswer(raw, processed);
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
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      {done && score === "Hot" && <Confetti />}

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
                onFreeText={handleOptionFreeText}
                disabled={inputLocked}
              />
            ) : (
              <>
                {inputError && <p className="input-error">{inputError}</p>}
                <form className="text-input-row" onSubmit={handleTextSubmit}>
                  <input
                    className="text-input"
                    type="text"
                    placeholder={currentQ?.placeholder || "Type your answer..."}
                    value={inputVal}
                    onChange={(e) => {
                      setInputVal(e.target.value);
                      if (inputError) setInputError("");
                    }}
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
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
