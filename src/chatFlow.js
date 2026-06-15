export const QUESTIONS = [
  {
    id: "greeting",
    message:
      "Hi there! 👋 I'm Aria, your flooring specialist. I'll help match you with the right solution for your project. What's your name?",
    field: "name",
    inputType: "text",
    placeholder: "Your first name...",
    validate: (v) => v.trim().length > 1,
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
  },
  {
    id: "floor_type",
    message: "Great choice! Do you have a flooring type in mind?",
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
  },
  {
    id: "sqft",
    message:
      "Roughly how many square feet are we working with? (Ballpark is fine!)",
    field: "sqft",
    inputType: "options",
    options: [
      "Under 300 sq ft",
      "300–800 sq ft",
      "800–1,500 sq ft",
      "1,500+ sq ft",
    ],
  },
  {
    id: "budget",
    message: "What's your approximate budget for this project?",
    field: "budget",
    inputType: "options",
    options: [
      "Under $1,000",
      "$1,000–$3,000",
      "$3,000–$7,000",
      "$7,000+",
      "Not sure / need estimate",
    ],
  },
  {
    id: "timeline",
    message: "When are you hoping to get started?",
    field: "timeline",
    inputType: "options",
    options: [
      "ASAP (within 2 weeks)",
      "1–2 months",
      "3–6 months",
      "Just exploring for now",
    ],
  },
  {
    id: "location",
    message: "What city or zip code are you located in?",
    field: "location",
    inputType: "text",
    placeholder: "City or zip code...",
    validate: (v) => v.trim().length > 2,
  },
  {
    id: "phone",
    message:
      "Almost done! What's the best phone number or email to reach you?",
    field: "contact",
    inputType: "text",
    placeholder: "Phone or email...",
    validate: (v) => v.trim().length > 4,
  },
];

export function scoreLead(answers) {
  let score = 0;

  // Budget scoring (0–3)
  if (answers.budget === "$7,000+") score += 3;
  else if (answers.budget === "$3,000–$7,000") score += 2;
  else if (answers.budget === "$1,000–$3,000") score += 1;

  // Timeline scoring (0–3)
  if (answers.timeline === "ASAP (within 2 weeks)") score += 3;
  else if (answers.timeline === "1–2 months") score += 2;
  else if (answers.timeline === "3–6 months") score += 1;

  // Project size scoring (0–2)
  if (answers.sqft === "1,500+ sq ft") score += 2;
  else if (answers.sqft === "800–1,500 sq ft") score += 2;
  else if (answers.sqft === "300–800 sq ft") score += 1;

  // Project type scoring (0–1)
  if (
    answers.projectType === "Install new flooring" ||
    answers.projectType === "Replace existing flooring"
  )
    score += 1;

  if (score >= 6) return "Hot";
  if (score >= 3) return "Warm";
  return "Cold";
}

export function getScoreDetails(score, answers) {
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
