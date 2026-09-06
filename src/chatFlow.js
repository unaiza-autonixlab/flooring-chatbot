import { extractName, extractLocation, validateContact, isLikelyName } from "./nlp";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const PRICE_PER_SQFT = {
  "Hardwood":            [8,  15],
  "Luxury Vinyl (LVP)": [4,   8],
  "Tile":                [5,  10],
  "Carpet":              [3,   6],
  "Laminate":            [3,   7],
  "Not sure":            [4,  10],
};

const SQFT_MIDPOINT = {
  "Under 300 sq ft":  200,
  "300–800 sq ft":    550,
  "800–1,500 sq ft": 1150,
  "1,500+ sq ft":    2000,
};

const TIMELINE_SHORT = {
  "ASAP (within 2 weeks)":  "ASAP",
  "1–2 months":             "within 1–2 months",
  "3–6 months":             "in 3–6 months",
  "Just exploring for now": null,
};

export function getEstimate(answers) {
  const sqft   = SQFT_MIDPOINT[answers.sqft];
  const prices = PRICE_PER_SQFT[answers.floorType];
  if (!sqft || !prices) return null;
  const low  = Math.round((sqft * prices[0]) / 100) * 100;
  const high = Math.round((sqft * prices[1]) / 100) * 100;
  return `$${low.toLocaleString()} – $${high.toLocaleString()}`;
}

export const QUESTIONS = [
  {
    id: "greeting",
    message: `${getGreeting()}! 👋 I'm Aria, your flooring specialist. I'll help match you with the right solution for your project. What's your name?`,
    field: "name",
    inputType: "text",
    placeholder: "Your first name...",
    extract: (v) => extractName(v),
    validate: (v) => isLikelyName(v),
    fallbackMessage:
      "I'd love to help with your flooring project! First, could you tell me your name?",
  },
  {
    id: "project_type",
    message: (name) =>
      `Nice to meet you, ${name}! What kind of flooring project are you looking to do?`,
    field: "projectType",
    inputType: "options",
    options: [
      "Install new flooring",
      "Replace existing flooring",
      "Repair / refinish",
      "Not sure yet",
    ],
    responses: {
      "Install new flooring":      "Exciting! A fresh install can completely transform a space.",
      "Replace existing flooring": "Smart move — upgrading flooring is one of the best ROI home improvements.",
      "Repair / refinish":         "Great choice — refinishing can make old floors look brand new at a fraction of the cost.",
      "Not sure yet":              "No problem at all — that's exactly what we're here to help figure out.",
    },
  },
  {
    id: "floor_type",
    // Skip this step entirely if they're doing a repair (they already have flooring)
    skipIf: (answers) => answers.projectType === "Repair / refinish",
    skipValue: "Existing flooring",
    message: (name, answers) => {
      if (answers.projectType === "Not sure yet") {
        return `What type of flooring are you drawn to, ${name} — or would you like us to help you choose?`;
      }
      return "Do you have a flooring type in mind?";
    },
    field: "floorType",
    inputType: "options",
    options: [
      "Hardwood",
      "Luxury Vinyl (LVP)",
      "Tile",
      "Carpet",
      "Laminate",
      "Not sure",
    ],
    responses: {
      "Hardwood":            "Timeless choice — hardwood adds real long-term value to a home.",
      "Luxury Vinyl (LVP)": "LVP is our most popular pick — waterproof, durable, and looks amazing.",
      "Tile":                "Perfect for high-moisture areas. Tile is incredibly durable and easy to maintain.",
      "Carpet":              "Great for bedrooms and living rooms — warm, soft, and cozy.",
      "Laminate":            "Smart pick — laminate gives you the hardwood look at a much lower price point.",
      "Not sure":            "No worries! We'll help you find the perfect material based on your space and lifestyle.",
    },
  },
  {
    id: "sqft",
    message: (name, answers) => {
      const floor =
        answers.floorType &&
        answers.floorType !== "Not sure" &&
        answers.floorType !== "Existing flooring"
          ? ` of ${answers.floorType.toLowerCase()}`
          : "";
      return `Roughly how many square feet${floor} are we working with? (Ballpark is fine!)`;
    },
    field: "sqft",
    inputType: "options",
    options: [
      "Under 300 sq ft",
      "300–800 sq ft",
      "800–1,500 sq ft",
      "1,500+ sq ft",
    ],
    responses: {
      "Under 300 sq ft":  "Got it — a focused area means a quicker install and lower overall cost.",
      "300–800 sq ft":    "Solid mid-size project. Should be a smooth and fast process!",
      "800–1,500 sq ft":  "That's a good-sized space — our crews handle these all the time.",
      "1,500+ sq ft":     "That's a large project — we have experienced crews built for exactly this.",
    },
  },
  {
    id: "budget",
    message: (name, answers) => {
      const floor =
        answers.floorType &&
        answers.floorType !== "Not sure" &&
        answers.floorType !== "Existing flooring"
          ? ` for the ${answers.floorType.toLowerCase()} project`
          : "";
      return `What's your approximate budget${floor}?`;
    },
    field: "budget",
    inputType: "options",
    options: [
      "Under $1,000",
      "$1,000–$3,000",
      "$3,000–$7,000",
      "$7,000+",
      "Not sure / need estimate",
    ],
    responses: {
      "Not sure / need estimate": "No problem — the estimate in your summary will give you a solid ballpark.",
    },
  },
  {
    id: "timeline",
    message: (name) => `When are you hoping to get started, ${name}?`,
    field: "timeline",
    inputType: "options",
    options: [
      "ASAP (within 2 weeks)",
      "1–2 months",
      "3–6 months",
      "Just exploring for now",
    ],
    responses: {
      "ASAP (within 2 weeks)":  "We'll make sure to prioritize getting someone out to you quickly.",
      "1–2 months":             "Perfect — that gives us time to plan everything and source the best materials.",
      "3–6 months":             "Great — planning ahead usually means better pricing and more options.",
      "Just exploring for now": "No rush at all — we'll be here whenever you're ready to move forward.",
    },
  },
  {
    id: "location",
    message: (name) =>
      `Almost there, ${name}! What city or zip code are you in? We'll match you with the right crew.`,
    field: "location",
    inputType: "text",
    placeholder: "City, state or zip code...",
    extract: (v) => extractLocation(v),
    validate: (v) => extractLocation(v).length > 1,
  },
  {
    id: "phone",
    // Recap everything before asking for contact
    message: (name, answers) => {
      const parts = [];
      if (
        answers.floorType &&
        answers.floorType !== "Not sure" &&
        answers.floorType !== "Existing flooring"
      ) {
        parts.push(answers.floorType);
      }
      if (answers.sqft) parts.push(`~${answers.sqft.toLowerCase()}`);
      if (answers.location) parts.push(`in ${answers.location}`);
      const tl = TIMELINE_SHORT[answers.timeline];
      if (tl) parts.push(`starting ${tl}`);

      return parts.length >= 2
        ? `Perfect, ${name}! So we're looking at ${parts.join(", ")} — what's the best number or email to reach you?`
        : `Last step, ${name}! What's the best phone number or email to reach you?`;
    },
    field: "contact",
    inputType: "text",
    placeholder: "Phone or email...",
    validate: (v) => validateContact(v),
    errorMessage: "Please enter a valid phone number or email address.",
  },
];

export function scoreLead(answers) {
  let score = 0;

  if (answers.budget === "$7,000+") score += 3;
  else if (answers.budget === "$3,000–$7,000") score += 2;
  else if (answers.budget === "$1,000–$3,000") score += 1;

  if (answers.timeline === "ASAP (within 2 weeks)") score += 3;
  else if (answers.timeline === "1–2 months") score += 2;
  else if (answers.timeline === "3–6 months") score += 1;

  if (answers.sqft === "1,500+ sq ft") score += 2;
  else if (answers.sqft === "800–1,500 sq ft") score += 2;
  else if (answers.sqft === "300–800 sq ft") score += 1;

  if (
    answers.projectType === "Install new flooring" ||
    answers.projectType === "Replace existing flooring"
  )
    score += 1;

  if (score >= 6) return "Hot";
  if (score >= 3) return "Warm";
  return "Cold";
}

export function getScoreDetails(score) {
  const map = {
    Hot: {
      color: "#ef4444",
      bg: "rgba(239,68,68,0.12)",
      border: "rgba(239,68,68,0.35)",
      emoji: "🔥",
      label: "Hot Lead",
      note: "High budget, urgent timeline. Priority follow-up within 24 hours.",
    },
    Warm: {
      color: "#f59e0b",
      bg: "rgba(245,158,11,0.12)",
      border: "rgba(245,158,11,0.35)",
      emoji: "✨",
      label: "Warm Lead",
      note: "Solid project scope. Follow up within 2–3 business days.",
    },
    Cold: {
      color: "#6b7280",
      bg: "rgba(107,114,128,0.12)",
      border: "rgba(107,114,128,0.35)",
      emoji: "❄️",
      label: "Cold Lead",
      note: "Early stage / lower budget. Add to nurture sequence.",
    },
  };
  return map[score];
}
