import type { Category, Transaction } from "../../lib/types";

export type CategoryMatchReason = "exact" | "history" | "keyword";

export interface CategorySuggestion {
  category: Category;
  reason: CategoryMatchReason;
}

interface VoteBucket {
  count: number;
  latestIndex: number;
}

interface KindHistoryIndex {
  byExactNote: Map<string, Map<string, VoteBucket>>;
  byToken: Map<string, Map<string, VoteBucket>>;
}

export interface CategoryHistoryIndex {
  expense: KindHistoryIndex;
  income: KindHistoryIndex;
}

interface KeywordCluster {
  /** Keywords that trigger this cluster (single words match exact tokens; phrases match word sequences). */
  keywords: string[];
  /** Candidate names matched against the user's real categories, ordered most-specific first. */
  categoryAliases: string[];
}

const STOP_WORDS = new Set([
  "a", "an", "and", "at", "by", "for", "from", "in", "my", "of", "on", "or",
  "paid", "pay", "payment", "sent", "spent", "the", "to", "via", "with",
  "upi", "gpay", "phonepe", "paytm", "card", "cash", "bank", "online", "app",
  "order", "buy", "bought", "got", "bill", "rs", "inr", "today", "yesterday",
]);

/**
 * Curated India-friendly merchant and description clusters, ordered most-specific
 * before broad fallbacks (e.g. coffee before food, groceries before food, fuel before transport).
 */
const EXPENSE_CLUSTERS: readonly KeywordCluster[] = [
  {
    keywords: [
      "coffee", "cafe", "espresso", "latte", "cappuccino", "mocha", "chai", "tea",
      "starbucks", "blue tokai", "third wave", "barista", "ccd", "chaayos", "chai point",
    ],
    categoryAliases: ["coffee", "cafe", "tea", "chai", "beverages", "drinks"],
  },
  {
    keywords: [
      "blinkit", "zepto", "instamart", "bigbasket", "bbnow", "dmart", "jio mart", "jiomart",
      "grocer", "grocery", "groceries", "supermarket", "kirana", "provisions", "ration",
      "veggies", "vegetables", "fruits", "milk", "bread", "eggs", "paneer", "curd",
      "dairy", "meat", "chicken", "fish", "mutton", "atta", "rice", "dal", "oil", "spices",
      "nature's basket", "reliance smart", "more supermarket", "spencers",
    ],
    categoryAliases: ["groceries", "grocery", "supermarket", "provisions", "mart", "essentials"],
  },
  {
    keywords: [
      "petrol", "diesel", "fuel", "cng", "ev charge", "charging", "hpcl", "bpcl", "iocl",
      "indian oil", "bharat petroleum", "shell", "tank full", "refuel",
    ],
    categoryAliases: ["fuel", "petrol", "diesel", "gas", "vehicle", "auto"],
  },
  {
    keywords: [
      "swiggy", "zomato", "eatsure", "eatclub", "box8", "dominos", "pizza hut", "pizza",
      "mcdonalds", "mcd", "kfc", "burger king", "burger", "subway", "biryani", "dosa",
      "idli", "vada", "paratha", "thali", "momos", "noodles", "maggi", "rolls", "shawarma",
      "lunch", "dinner", "breakfast", "brunch", "meal", "meals", "tiffin", "mess", "canteen",
      "snack", "snacks", "restaurant", "dhaba", "bistro", "bakery", "cake", "pastry",
      "dessert", "ice cream", "juice", "smoothie", "shake", "food", "dining", "eat", "eats",
      "coffee", "cafe", "chai", "tea", "starbucks", "blue tokai", "third wave", "chaayos",
    ],
    categoryAliases: ["food & dining", "food", "dining", "eating out", "restaurants", "meals", "snacks"],
  },
  {
    keywords: [
      "uber", "ola", "rapido", "namma yatri", "blusmart", "meru", "auto", "rickshaw",
      "cab", "taxi", "metro", "bus", "train", "irctc", "local", "flight", "indigo",
      "air india", "akasa", "spicejet", "vistara", "makemytrip", "mmt", "goibibo",
      "cleartrip", "redbus", "abhibus", "yatra", "toll", "fastag", "parking", "commute",
      "ride", "travel", "trip", "petrol", "diesel", "fuel", "cng", "ticket", "fare",
    ],
    categoryAliases: ["transport", "transportation", "travel", "commute", "rides", "cab", "mobility", "auto"],
  },
  {
    keywords: [
      "rent", "landlord", "broker", "brokerage", "deposit", "maintenance", "society",
      "pg", "hostel", "flat", "apartment", "housing", "mortgage", "emi", "home loan",
    ],
    categoryAliases: ["rent", "housing", "home", "accommodation", "society", "maintenance"],
  },
  {
    keywords: [
      "electricity", "electric", "ebill", "power", "bescom", "msedcl", "tata power",
      "adani electricity", "water", "gas", "cylinder", "lpg", "indane", "hp gas", "bharat gas",
      "wifi", "broadband", "internet", "jiofiber", "airtel fiber", "act fibernet", "excitel",
      "recharge", "jio", "airtel", "vi", "bsnl", "mobile", "postpaid", "prepaid", "dth",
      "tata play", "utility", "utilities", "bill", "bills", "phone", "sim", "landline",
    ],
    categoryAliases: ["bills & utilities", "bills", "utilities", "utility", "recharge", "internet", "phone", "wifi"],
  },
  {
    keywords: [
      "netflix", "spotify", "prime", "amazon prime", "hotstar", "jiohotstar", "disney",
      "youtube", "yt premium", "apple one", "icloud", "google one", "chatgpt", "openai",
      "claude", "gemini", "notion", "figma", "github", "dropbox", "canva", "subscription",
      "subscriptions", "membership", "saas", "plan", "renewal",
    ],
    categoryAliases: ["subscriptions", "subscription", "entertainment", "software", "digital", "media", "streaming"],
  },
  {
    keywords: [
      "movie", "movies", "cinema", "pvr", "inox", "cinepolis", "bookmyshow", "bms",
      "concert", "show", "event", "match", "bowling", "arcade", "game", "games", "gaming",
      "steam", "playstation", "ps5", "xbox", "nintendo", "outing", "party", "club", "pub",
      "bar", "beer", "drinks", "hangout", "netflix", "spotify", "prime", "hotstar",
    ],
    categoryAliases: ["entertainment", "fun", "leisure", "movies", "outing", "nightlife", "hobbies"],
  },
  {
    keywords: [
      "pharmacy", "medical", "medicine", "medicines", "meds", "medplus", "apollo", "1mg",
      "pharmeasy", "netmeds", "doctor", "doc", "clinic", "hospital", "dentist", "dental",
      "eye", "optician", "specs", "lab", "blood test", "pathology", "checkup", "scan",
      "xray", "mri", "physio", "therapy", "health", "healthcare", "insurance",
    ],
    categoryAliases: ["health", "healthcare", "medical", "medicine", "wellness", "pharmacy"],
  },
  {
    keywords: [
      "gym", "cult", "cultfit", "fitness", "yoga", "pilates", "swimming", "badminton",
      "turf", "cricket", "football", "protein", "whey", "creatine", "supplement", "supplements",
      "workout", "trainer", "decathlon",
    ],
    categoryAliases: ["fitness", "gym", "sports", "health", "wellness"],
  },
  {
    keywords: [
      "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "tatacliq", "tata cliq",
      "firstcry", "pepperfry", "ikea", "croma", "reliance digital", "vijay sales", "apple store",
      "zara", "hm", "h&m", "uniqlo", "westside", "pantaloons", "lifestyle", "shoppers stop",
      "clothes", "clothing", "shirt", "tshirt", "jeans", "pants", "shoes", "sneakers", "dress",
      "bag", "backpack", "watch", "laptop", "headphones", "earbuds", "charger", "cable",
      "gadget", "electronics", "mall", "shopping", "purchase",
    ],
    categoryAliases: ["shopping", "clothes", "clothing", "apparel", "electronics", "retail", "lifestyle"],
  },
  {
    keywords: [
      "course", "udemy", "coursera", "edx", "scaler", "books", "book", "kindle", "audible",
      "stationery", "notebook", "pen", "tuition", "coaching", "exam", "certification",
      "college", "university", "school", "fees", "workshop", "seminar", "education", "study",
    ],
    categoryAliases: ["education", "learning", "books", "courses", "study"],
  },
  {
    keywords: [
      "salon", "haircut", "barber", "spa", "massage", "grooming", "skincare", "cosmetics",
      "makeup", "perfume", "trim", "waxing", "facial", "laundry", "dry clean", "dryclean",
      "ironing", "maid", "cook", "cleaning", "urban company", "plumber", "electrician",
      "carpenter", "repair", "servicing", "service",
    ],
    categoryAliases: ["personal care", "personal", "grooming", "self care", "home", "household", "services", "misc"],
  },
  {
    keywords: [
      "gift", "gifts", "birthday", "anniversary", "wedding", "flowers", "bouquet", "ferns n petals",
      "fnp", "donation", "charity", "ngo", "tip", "envelope", "shagun",
    ],
    categoryAliases: ["gifts", "gift", "donations", "charity", "family", "social", "personal"],
  },
  {
    keywords: ["pet", "pets", "vet", "veterinary", "dog", "cat", "pedigree", "whiskas", "litter", "kibble"],
    categoryAliases: ["pets", "pet", "pet care"],
  },
  {
    keywords: ["sip", "mutual fund", "mf", "zerodha", "groww", "upstox", "kuvera", "ppf", "nps", "stocks", "equity", "etf", "gold"],
    categoryAliases: ["investment", "investments", "investing", "savings", "sip"],
  },
];

const INCOME_CLUSTERS: readonly KeywordCluster[] = [
  {
    keywords: ["salary", "payroll", "paycheck", "stipend", "wage", "wages", "bonus", "arrears", "ctc"],
    categoryAliases: ["salary", "payroll", "income", "work", "job"],
  },
  {
    keywords: ["freelance", "client", "invoice", "gig", "consulting", "contract", "commission", "side hustle", "project", "payout"],
    categoryAliases: ["freelance", "freelancing", "consulting", "business", "side income", "client"],
  },
  {
    keywords: ["refund", "cashback", "reversal", "reimburse", "reimbursement", "reward", "rewards", "chargeback", "return"],
    categoryAliases: ["refund", "refunds", "cashback", "reimbursement", "rewards"],
  },
  {
    keywords: ["dividend", "interest", "fd", "savings interest", "yield", "coupon", "capital gain", "profit", "redeem", "redemption"],
    categoryAliases: ["interest", "dividend", "dividends", "investment", "investments", "returns"],
  },
  {
    keywords: ["gift", "bonus gift", "allowance", "pocket money", "from mom", "from dad", "parents", "family", "shagun"],
    categoryAliases: ["gift", "gifts", "family", "allowance", "other"],
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9&\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function recordVote(
  map: Map<string, Map<string, VoteBucket>>,
  key: string,
  categoryId: string,
  index: number
) {
  let votes = map.get(key);
  if (!votes) {
    votes = new Map();
    map.set(key, votes);
  }
  const existing = votes.get(categoryId);
  if (existing) {
    existing.count += 1;
    existing.latestIndex = Math.min(existing.latestIndex, index);
  } else {
    votes.set(categoryId, { count: 1, latestIndex: index });
  }
}

/**
 * Index the user's recent transactions (assumed newest-first from the API) so
 * command palette descriptions can learn personalized category mappings locally.
 */
export function buildCategoryHistory(transactions: Transaction[]): CategoryHistoryIndex {
  const index: CategoryHistoryIndex = {
    expense: { byExactNote: new Map(), byToken: new Map() },
    income: { byExactNote: new Map(), byToken: new Map() },
  };

  for (let i = 0; i < transactions.length; i++) {
    const txn = transactions[i];
    if (txn.type !== "expense" && txn.type !== "income") continue;
    const categoryId = txn.categoryId ?? txn.category?.id;
    if (!categoryId || !txn.note) continue;

    const normalized = normalizeText(txn.note);
    if (!normalized) continue;

    const bucket = index[txn.type];
    recordVote(bucket.byExactNote, normalized, categoryId, i);

    const uniqueTokens = new Set(tokenize(txn.note).filter((t) => t.length >= 3));
    for (const token of uniqueTokens) {
      recordVote(bucket.byToken, token, categoryId, i);
    }
  }

  return index;
}

function pickWinningCategory(
  scores: Map<string, { score: number; latestIndex: number }>,
  categoryById: Map<string, Category>
): Category | undefined {
  let best: { cat: Category; score: number; latestIndex: number } | undefined;

  for (const [categoryId, entry] of scores) {
    const cat = categoryById.get(categoryId);
    if (!cat) continue;
    if (
      !best ||
      entry.score > best.score ||
      (entry.score === best.score && entry.latestIndex < best.latestIndex)
    ) {
      best = { cat, score: entry.score, latestIndex: entry.latestIndex };
    }
  }

  return best?.cat;
}

function matchExactCategoryName(note: string, candidates: Category[]): Category | undefined {
  const trimmed = note.trim();
  if (!trimmed) return undefined;

  const sorted = [...candidates].sort((a, b) => b.name.trim().length - a.name.trim().length);
  for (const cat of sorted) {
    const name = cat.name.trim();
    if (!name) continue;
    const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(name)}(?=\\s|$|[.,!?;:])`, "i");
    if (pattern.test(trimmed)) return cat;
  }
  return undefined;
}

function matchFromHistory(
  note: string,
  candidates: Category[],
  kindIndex: KindHistoryIndex
): Category | undefined {
  const normalized = normalizeText(note);
  if (!normalized) return undefined;

  const categoryById = new Map(candidates.map((c) => [c.id, c]));

  // Exact past note match (highest history confidence).
  const exactVotes = kindIndex.byExactNote.get(normalized);
  if (exactVotes) {
    const scores = new Map<string, { score: number; latestIndex: number }>();
    for (const [catId, vote] of exactVotes) {
      scores.set(catId, { score: vote.count, latestIndex: vote.latestIndex });
    }
    const exactHit = pickWinningCategory(scores, categoryById);
    if (exactHit) return exactHit;
  }

  // Weighted meaningful-token overlap across past notes.
  const tokens = tokenize(note).filter((t) => t.length >= 3);
  if (tokens.length === 0) return undefined;

  const combined = new Map<string, { score: number; latestIndex: number }>();
  for (const token of tokens) {
    const tokenVotes = kindIndex.byToken.get(token);
    if (!tokenVotes) continue;
    const tokenWeight = token.length >= 5 ? 1.35 : 1;
    for (const [catId, vote] of tokenVotes) {
      if (!categoryById.has(catId)) continue;
      const prev = combined.get(catId);
      const added = vote.count * tokenWeight;
      if (prev) {
        prev.score += added;
        prev.latestIndex = Math.min(prev.latestIndex, vote.latestIndex);
      } else {
        combined.set(catId, { score: added, latestIndex: vote.latestIndex });
      }
    }
  }

  return pickWinningCategory(combined, categoryById);
}

function clusterMatchesNote(
  cluster: KeywordCluster,
  normalizedNote: string,
  tokenSet: Set<string>
): boolean {
  const padded = ` ${normalizedNote} `;
  for (const keyword of cluster.keywords) {
    if (keyword.includes(" ")) {
      if (padded.includes(` ${keyword} `)) return true;
    } else if (tokenSet.has(keyword)) {
      return true;
    }
  }
  return false;
}

function findCategoryByAliases(aliases: string[], candidates: Category[]): Category | undefined {
  const normalizedCats = candidates.map((cat) => ({
    cat,
    name: normalizeText(cat.name),
    words: normalizeText(cat.name).split(" ").filter(Boolean),
  }));

  // 1. Exact alias match
  for (const alias of aliases) {
    const hit = normalizedCats.find((c) => c.name === alias);
    if (hit) return hit.cat;
  }
  // 2. Whole-word match inside compound names (e.g. "Food & Dining" matches "food")
  for (const alias of aliases) {
    const hit = normalizedCats.find((c) => c.words.includes(alias) || ` ${c.name} `.includes(` ${alias} `));
    if (hit) return hit.cat;
  }
  // 3. Prefix/stem match for longer aliases (e.g. "grocer" matches "Groceries")
  for (const alias of aliases) {
    if (alias.length < 4) continue;
    const hit = normalizedCats.find((c) => c.name.startsWith(alias) || c.words.some((w) => w.startsWith(alias)));
    if (hit) return hit.cat;
  }
  return undefined;
}

function matchCategoryByPrefix(note: string, candidates: Category[]): Category | undefined {
  const tokens = tokenize(note).filter((t) => t.length >= 4);
  if (tokens.length === 0) return undefined;

  for (const token of tokens) {
    const hit = candidates.find((cat) => {
      const catWords = normalizeText(cat.name).split(" ").filter(Boolean);
      return catWords.some((word) => word.length >= 4 && (word.startsWith(token) || (token.length >= 5 && token.startsWith(word))));
    });
    if (hit) return hit;
  }
  return undefined;
}

/**
 * Suggest one of the user's real categories from a quick-entry description:
 * 1. Exact user category name mention ("exact")
 * 2. Exact past note or weighted token match in user history ("history")
 * 3. Curated India-friendly merchant/keyword clusters & prefixes ("keyword")
 */
export function suggestCategory(
  note: string,
  kind: "expense" | "income",
  categories: Category[],
  history?: CategoryHistoryIndex
): CategorySuggestion | undefined {
  const trimmed = note.trim();
  if (!trimmed) return undefined;

  const candidates = categories.filter((c) => c.kind === kind && c.name.trim().length > 0);
  if (candidates.length === 0) return undefined;

  const exact = matchExactCategoryName(trimmed, candidates);
  if (exact) return { category: exact, reason: "exact" };

  if (history) {
    const fromHistory = matchFromHistory(trimmed, candidates, history[kind]);
    if (fromHistory) return { category: fromHistory, reason: "history" };
  }

  const normalizedNote = normalizeText(trimmed);
  if (!normalizedNote) return undefined;
  const tokenSet = new Set(normalizedNote.split(" ").filter(Boolean));
  const clusters = kind === "income" ? INCOME_CLUSTERS : EXPENSE_CLUSTERS;

  for (const cluster of clusters) {
    if (!clusterMatchesNote(cluster, normalizedNote, tokenSet)) continue;
    const matched = findCategoryByAliases(cluster.categoryAliases, candidates);
    if (matched) return { category: matched, reason: "keyword" };
  }

  const prefix = matchCategoryByPrefix(trimmed, candidates);
  if (prefix) return { category: prefix, reason: "keyword" };

  return undefined;
}
