const STOP_WORDS = new Set([
  "hi", "hello", "hey", "there", "yes", "no", "sure", "okay", "ok",
  "um", "uh", "well", "so", "just", "the", "a", "an", "and", "or",
  "but", "is", "it", "my", "me", "you", "we", "they", "he", "she",
  "how", "are", "what", "who", "where", "when", "why", "nice", "good",
  "great", "fine", "thanks", "thank",
]);

const NAME_PATTERNS = [
  /\bmy name(?:'s| is)\s+([a-zA-Z'-]+)/i,
  /\bi(?:'m| am)\s+([a-zA-Z'-]+)/i,
  /\bcall me\s+([a-zA-Z'-]+)/i,
  /\bit(?:'s| is)\s+([a-zA-Z'-]+)/i,
  /\bthis is\s+([a-zA-Z'-]+)/i,
  /\bname(?:'s| is)\s+([a-zA-Z'-]+)/i,
  /^(?:hi|hello|hey)[,!\s]+([a-zA-Z'-]+)/i,
];

function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function extractName(input) {
  const text = input.trim();

  for (const pattern of NAME_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const candidate = match[1];
      if (!STOP_WORDS.has(candidate.toLowerCase())) {
        return capitalize(candidate);
      }
    }
  }

  const words = text.split(/[\s,!.?]+/).filter(Boolean);
  for (const word of words) {
    const clean = word.replace(/[^a-zA-Z'-]/g, "");
    if (clean.length >= 1 && !STOP_WORDS.has(clean.toLowerCase())) {
      return capitalize(clean);
    }
  }

  return capitalize(text.split(/\s+/)[0]);
}

export function isLikelyName(input) {
  const text = input.trim();
  for (const pattern of NAME_PATTERNS) {
    if (pattern.test(text)) return true;
  }
  const words = text.split(/\s+/);
  if (words.length <= 3 && !/\d/.test(text)) return true;
  return false;
}

export function extractLocation(input) {
  const text = input.trim();

  if (/^\d{5}(-\d{4})?$/.test(text)) return text;
  if (text.split(/\s+/).length <= 4 && /^[a-zA-Z\d][a-zA-Z\d\s,.-]+$/.test(text)) return text;

  const patterns = [
    /\b(?:i(?:'m| am)|i live|i(?:'m| am) located|i(?:'m| am) based)\s+(?:in|from)\s+(.+?)(?:[.!?]|$)/i,
    /\b(?:located in|based in|living in|from|in)\s+([a-zA-Z\d][^.!?,]*?)(?:[.!?,]|$)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }

  return text;
}

export function validateContact(input) {
  const t = input.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t);
  const isPhone = /^[+]?[(]?\d{3}[)]?[-\s.]?\d{3}[-\s.]?\d{4,6}$/.test(t);
  return isEmail || isPhone;
}

export function fuzzyMatchOption(input, options) {
  const lower = input.toLowerCase().trim();

  // Exact match first
  const exact = options.find((o) => o.toLowerCase() === lower);
  if (exact) return exact;

  // Check if any option's significant keywords appear in the input
  for (const opt of options) {
    const keywords = opt.toLowerCase()
      .split(/[\s/(),+$–-]+/)
      .filter((w) => w.length >= 4);
    if (keywords.length > 0 && keywords.some((k) => lower.includes(k))) return opt;
  }

  // Check if input words appear in any option
  const inputWords = lower.split(/\s+/).filter((w) => w.length >= 4);
  if (inputWords.length > 0) {
    for (const opt of options) {
      const optLower = opt.toLowerCase();
      if (inputWords.some((w) => optLower.includes(w))) return opt;
    }
  }

  return null;
}
