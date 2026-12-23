import { toYmd } from "../../lib/date";
import { resolveThemeColor } from "../../lib/colors";
import { formatMoney } from "../../lib/format";
import { getPresetRange } from "../../lib/transaction-filters";
import type { Account, Category, TxnType } from "../../lib/types";
import type { Theme } from "../../lib/theme";

export type CommandGroup =
  | "Quick Entry"
  | "Navigate"
  | "Activity"
  | "Accounts"
  | "Preferences"
  | "Categories";

export const COMMAND_GROUP_ORDER: readonly CommandGroup[] = [
  "Quick Entry",
  "Navigate",
  "Activity",
  "Accounts",
  "Preferences",
  "Categories",
];

export interface TransactionFormDraft {
  type?: TxnType;
  amount?: string;
  note?: string;
  categoryId?: string;
  fromAccountId?: string;
  toAccountId?: string;
  date?: string; // yyyy-mm-dd
}

export interface QuickEntryDraft extends TransactionFormDraft {
  type: "expense" | "income";
  amount: string;
  note: string;
  date?: string;
  categoryId?: string;
  categoryName?: string;
  isYesterday?: boolean;
}

export interface CommandItem {
  id: string;
  label: string;
  subtitle?: string;
  group: CommandGroup;
  icon: string;
  iconColor?: string;
  shortcut?: string;
  trailingText?: string;
  keywords?: string[];
  /** Pins a parsed quick-entry draft or fallback search relative to scored items. */
  pin?: "top" | "bottom";
  run: () => void;
}

export interface CommandGroupSection {
  group: CommandGroup;
  items: CommandItem[];
}

export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

export function primaryModLabel(): string {
  return isApplePlatform() ? "⌘" : "Ctrl";
}

export function primaryModShortcut(key: string): string {
  return isApplePlatform() ? `⌘${key}` : `Ctrl+${key}`;
}

export function dayRangeIso(offsetDays = 0, base = new Date()): { from: string; to: string } {
  const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  const from = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, 0, 0, 0);
  const to = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 23, 59, 59, 999);
  return { from: from.toISOString(), to: to.toISOString() };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeAmount(raw: string): string | null {
  const cleaned = raw.replace(/,/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return cleaned;
}

function matchCategory(
  note: string,
  kind: "expense" | "income",
  categories: Category[]
): Category | undefined {
  const trimmed = note.trim();
  if (!trimmed) return undefined;

  const candidates = categories
    .filter((c) => c.kind === kind && c.name.trim().length > 0)
    .sort((a, b) => b.name.trim().length - a.name.trim().length);

  for (const cat of candidates) {
    const escaped = escapeRegExp(cat.name.trim());
    const pattern = new RegExp(`(?:^|\\s)${escaped}(?=\\s|$|[.,!?;:])`, "i");
    if (pattern.test(trimmed)) return cat;
  }
  return undefined;
}

const AMOUNT_PREFIX_RE = /^([+-])?(?:(?:₹|rs\.?|inr)\s*)?(\d+(?:,\d+)*(?:\.\d{1,2})?)(?:\s+(.*))?$/i;
const AMOUNT_SUFFIX_RE = /^(.+?)\s+([+-])?(?:(?:₹|rs\.?|inr)\s*)?(\d+(?:,\d+)*(?:\.\d{1,2})?)$/i;
const ALT_SHORTCUT_QUERY_RE = /^alt\s+\d+$/i;

/**
 * Conservatively parse EOD quick-entry strings like:
 * "250 lunch", "₹1,250.50 groceries", "+5000 salary", "coffee 80", "250 dinner yesterday".
 * Returns null for ordinary navigation queries.
 */
export function parseQuickEntry(
  raw: string,
  categories: Category[],
  base = new Date()
): QuickEntryDraft | null {
  let text = raw.trim().replace(/\s+/g, " ");
  if (!text || ALT_SHORTCUT_QUERY_RE.test(text)) return null;

  // Reject malformed multi-decimal or negative-zero inputs before matching.
  let isYesterday = false;
  let explicitDate: string | undefined;

  const trailingDateMatch = text.match(/^(.*)\s+(yesterday|yest|yday|today)$/i);
  const leadingDateMatch = text.match(/^(yesterday|yest|yday|today)\s+(.*)$/i);
  if (trailingDateMatch) {
    const word = trailingDateMatch[2].toLowerCase();
    text = trailingDateMatch[1].trim();
    if (word !== "today") {
      isYesterday = true;
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1);
      explicitDate = toYmd(d);
    } else {
      explicitDate = toYmd(base);
    }
  } else if (leadingDateMatch) {
    const word = leadingDateMatch[1].toLowerCase();
    text = leadingDateMatch[2].trim();
    if (word !== "today") {
      isYesterday = true;
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1);
      explicitDate = toYmd(d);
    } else {
      explicitDate = toYmd(base);
    }
  }

  let sign: string | undefined;
  let rawAmount: string | undefined;
  let note = "";

  const prefixMatch = text.match(AMOUNT_PREFIX_RE);
  if (prefixMatch) {
    sign = prefixMatch[1];
    rawAmount = prefixMatch[2];
    note = (prefixMatch[3] ?? "").trim();
  } else {
    const suffixMatch = text.match(AMOUNT_SUFFIX_RE);
    if (suffixMatch) {
      note = suffixMatch[1].trim();
      sign = suffixMatch[2];
      rawAmount = suffixMatch[3];
    }
  }

  if (!rawAmount) return null;
  const amount = normalizeAmount(rawAmount);
  if (!amount) return null;

  // Avoid stealing plain decimal leftovers like "250.123" that failed suffix/prefix normalization.
  const type: "expense" | "income" = sign === "+" ? "income" : "expense";
  const matchedCat = matchCategory(note, type, categories);

  return {
    type,
    amount,
    note,
    ...(explicitDate ? { date: explicitDate } : {}),
    ...(matchedCat ? { categoryId: matchedCat.id, categoryName: matchedCat.name } : {}),
    ...(isYesterday ? { isYesterday: true } : {}),
  };
}

function isSubsequence(needle: string, haystack: string): boolean {
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) ni++;
  }
  return ni === needle.length;
}

function scoreToken(item: CommandItem, token: string): number {
  const label = item.label.toLowerCase();
  const subtitle = (item.subtitle ?? "").toLowerCase();
  const group = item.group.toLowerCase();
  const keywords = (item.keywords ?? []).map((k) => k.toLowerCase());

  if (label === token) return 120;
  if (label.startsWith(token)) return 100;

  const labelWords = label.split(/[\s:/·-]+/).filter(Boolean);
  if (labelWords.some((w) => w.startsWith(token))) return 85;
  if (label.includes(token)) return 70;

  if (keywords.some((k) => k === token)) return 65;
  if (keywords.some((k) => k.startsWith(token))) return 55;
  if (keywords.some((k) => k.includes(token))) return 45;

  if (subtitle.includes(token)) return 35;
  if (group.startsWith(token)) return 30;
  if (group.includes(token)) return 20;

  if (token.length >= 2 && isSubsequence(token, label)) return 12;
  return 0;
}

/** Score a command item against a multi-token search query (0 means no match). */
export function scoreCommand(item: CommandItem, query: string): number {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;

  let total = 0;
  for (const token of tokens) {
    const s = scoreToken(item, token);
    if (s === 0) return 0;
    total += s;
  }
  return total;
}

export interface BuildCommandOptions {
  query: string;
  accounts: Account[];
  categories: Category[];
  theme: Theme;
  navigate: (to: string, state?: { focusSearch?: boolean }) => void;
  openAdd: (draft?: TransactionFormDraft) => void;
  toggleTheme: () => void;
  openShortcuts: () => void;
  now?: Date;
}

export function buildCommandSections({
  query,
  accounts,
  categories,
  theme,
  navigate,
  openAdd,
  toggleTheme,
  openShortcuts,
  now = new Date(),
}: BuildCommandOptions): CommandGroupSection[] {
  const trimmed = query.trim();
  const hasQuery = trimmed.length > 0;
  const mod = primaryModLabel();

  const items: CommandItem[] = [
    // Quick Entry
    {
      id: "action-add-expense",
      label: "Add expense",
      subtitle: "Log a new spend",
      group: "Quick Entry",
      icon: "arrow-up",
      iconColor: "var(--expense)",
      shortcut: "Alt+T",
      keywords: ["new", "transaction", "spend", "spent", "log", "eod", "entry", "pay", "paid"],
      run: () => openAdd({ type: "expense" }),
    },
    {
      id: "action-add-income",
      label: "Add income",
      subtitle: "Log salary, refund, or inflow",
      group: "Quick Entry",
      icon: "arrow-down",
      iconColor: "var(--income)",
      keywords: ["new", "transaction", "deposit", "salary", "received", "earning", "inflow"],
      run: () => openAdd({ type: "income" }),
    },
    {
      id: "action-add-transfer",
      label: "Add transfer",
      subtitle: "Move money between accounts",
      group: "Quick Entry",
      icon: "arrow-right-arrow-left",
      iconColor: "var(--transfer)",
      keywords: ["new", "transaction", "move", "internal", "self"],
      run: () => openAdd({ type: "transfer" }),
    },

    // Navigate
    {
      id: "nav-home",
      label: "Home",
      subtitle: "Overview, balance & spending breakdown",
      group: "Navigate",
      icon: "home",
      shortcut: "Alt+1",
      keywords: ["overview", "dashboard", "net worth", "balance", "summary", "alt 1"],
      run: () => navigate("/"),
    },
    {
      id: "nav-budget",
      label: "Budget",
      subtitle: "Daily allowance, pace & affordability",
      group: "Navigate",
      icon: "invest",
      shortcut: "Alt+2",
      keywords: ["limit", "allowance", "pace", "affordability", "monthly", "daily", "alt 2"],
      run: () => navigate("/budget"),
    },
    {
      id: "nav-activity",
      label: "Activity",
      subtitle: "Full transaction ledger & filters",
      group: "Navigate",
      icon: "activity",
      shortcut: "Alt+3",
      keywords: ["transactions", "ledger", "history", "spends", "list", "alt 3"],
      run: () => navigate("/transactions"),
    },
    {
      id: "nav-accounts",
      label: "Accounts",
      subtitle: "Balances & savings goals",
      group: "Navigate",
      icon: "wallet",
      shortcut: "Alt+4",
      keywords: ["bank", "cash", "card", "wallet", "savings", "goals", "balances", "alt 4"],
      run: () => navigate("/accounts"),
    },
    {
      id: "nav-settings",
      label: "Settings",
      subtitle: "Profile, monthly budget, categories & exports",
      group: "Navigate",
      icon: "settings",
      shortcut: "Alt+5",
      keywords: ["preferences", "profile", "password", "logout", "categories", "install", "alt 5"],
      run: () => navigate("/settings"),
    },

    // Activity review shortcuts (great for EOD check-ins)
    {
      id: "activity-search",
      label: "Search Activity",
      subtitle: "Open ledger and focus search bar",
      group: "Activity",
      icon: "search",
      shortcut: "Alt+F",
      keywords: ["find", "filter", "notes", "transactions", "lookup"],
      run: () => navigate("/transactions", { focusSearch: true }),
    },
    {
      id: "activity-today",
      label: "Today's transactions",
      subtitle: "Review everything logged today",
      group: "Activity",
      icon: "activity",
      keywords: ["eod", "today", "daily", "recent", "review"],
      run: () => {
        const { from, to } = dayRangeIso(0, now);
        navigate(`/transactions?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      },
    },
    {
      id: "activity-yesterday",
      label: "Yesterday's transactions",
      subtitle: "Review yesterday's entries",
      group: "Activity",
      icon: "activity",
      keywords: ["yesterday", "previous day", "review"],
      run: () => {
        const { from, to } = dayRangeIso(-1, now);
        navigate(`/transactions?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      },
    },
    {
      id: "activity-month",
      label: "This month's transactions",
      subtitle: "Filter Activity to the current month",
      group: "Activity",
      icon: "activity",
      keywords: ["monthly", "current month", "statement"],
      run: () => {
        const range = getPresetRange("this_month", now);
        const params = new URLSearchParams();
        if (range.from) params.set("from", range.from);
        if (range.to) params.set("to", range.to);
        navigate(`/transactions?${params.toString()}`);
      },
    },

    // Preferences
    {
      id: "pref-theme",
      label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
      subtitle: `Currently using ${theme} appearance`,
      group: "Preferences",
      icon: theme === "dark" ? "sun" : "moon",
      keywords: ["theme", "appearance", "dark", "light", "color", "mode", "toggle"],
      run: toggleTheme,
    },
    {
      id: "pref-report",
      label: "Export PDF report",
      subtitle: "Open report export in Settings",
      group: "Preferences",
      icon: "download",
      keywords: ["download", "pdf", "statement", "export", "summary", "report"],
      run: () => navigate("/settings#report"),
    },
    {
      id: "pref-shortcuts",
      label: "Keyboard shortcuts",
      subtitle: `View all hotkeys (${mod}+K, Alt+1–5…)`,
      group: "Preferences",
      icon: "keyboard",
      shortcut: "Alt+/",
      keywords: ["help", "hotkeys", "keys", "guide", "commands"],
      run: openShortcuts,
    },
  ];

  // Accounts (active first, then archived)
  const sortedAccounts = [...accounts].sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return a.order - b.order;
  });

  for (const account of sortedAccounts) {
    const color = resolveThemeColor(account.color);
    items.push({
      id: `account-filter-${account.id}`,
      label: account.name,
      subtitle: account.archived
        ? `Archived ${account.type} · View transactions`
        : `${account.type} · View transactions`,
      group: "Accounts",
      icon: account.icon,
      iconColor: color,
      trailingText: formatMoney(account.balance),
      keywords: [account.type, "account", "filter", "balance", ...(account.archived ? ["archived"] : [])],
      run: () => navigate(`/transactions?accountId=${encodeURIComponent(account.id)}`),
    });

    // Expose account-scoped quick entry when searching so default list stays calm.
    if (hasQuery && !account.archived && account.type !== "savings") {
      items.push({
        id: `account-spend-${account.id}`,
        label: `Add expense from ${account.name}`,
        subtitle: "Open transaction sheet with this account selected",
        group: "Quick Entry",
        icon: account.icon,
        iconColor: color,
        keywords: [account.name, account.type, "expense", "spend", "add", "log", "pay"],
        run: () => openAdd({ type: "expense", fromAccountId: account.id }),
      });
    }
  }

  // Categories
  for (const cat of categories) {
    const color = resolveThemeColor(cat.color);
    const kindLabel = cat.kind === "income" ? "Income" : "Expense";
    items.push({
      id: `category-filter-${cat.id}`,
      label: cat.name,
      subtitle: `${kindLabel} category · View transactions`,
      group: "Categories",
      icon: cat.icon,
      iconColor: color,
      keywords: [kindLabel, "category", "filter", "spending"],
      run: () => navigate(`/transactions?categoryId=${encodeURIComponent(cat.id)}`),
    });
  }

  // Dynamic entries when typing
  const pinnedTop: CommandItem[] = [];
  const pinnedBottom: CommandItem[] = [];

  if (hasQuery) {
    const draft = parseQuickEntry(trimmed, categories, now);
    if (draft) {
      const amountMinor = Math.round(Number(draft.amount) * 100);
      const formatted = formatMoney(amountMinor);
      const parts: string[] = [];
      if (draft.note) parts.push(draft.note);
      if (draft.categoryName) parts.push(draft.categoryName);
      if (draft.isYesterday) parts.push("Yesterday");
      pinnedTop.push({
        id: "quick-entry-draft",
        label: draft.type === "income" ? `Add income: ${formatted}` : `Add expense: ${formatted}`,
        subtitle:
          parts.length > 0
            ? `${parts.join(" · ")} · Review & save`
            : "Opens transaction sheet pre-filled",
        group: "Quick Entry",
        icon: draft.type === "income" ? "arrow-down" : "arrow-up",
        iconColor: draft.type === "income" ? "var(--income)" : "var(--expense)",
        shortcut: "Enter",
        pin: "top",
        run: () =>
          openAdd({
            type: draft.type,
            amount: draft.amount,
            note: draft.note,
            ...(draft.categoryId ? { categoryId: draft.categoryId } : {}),
            ...(draft.date ? { date: draft.date } : {}),
          }),
      });
    }

    pinnedBottom.push({
      id: "search-activity-query",
      label: `Search Activity for “${trimmed}”`,
      subtitle: "Find matching transactions across your ledger",
      group: "Activity",
      icon: "search",
      pin: "bottom",
      run: () => navigate(`/transactions?q=${encodeURIComponent(trimmed)}`),
    });
  }

  if (!hasQuery) {
    const byGroup = new Map<CommandGroup, CommandItem[]>();
    for (const item of items) {
      const list = byGroup.get(item.group) ?? [];
      list.push(item);
      byGroup.set(item.group, list);
    }
    return COMMAND_GROUP_ORDER.filter((g) => (byGroup.get(g)?.length ?? 0) > 0).map((group) => ({
      group,
      items: byGroup.get(group)!,
    }));
  }

  const scored = items
    .map((item, idx) => ({ item, score: scoreCommand(item, trimmed), idx }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const gDiff =
        COMMAND_GROUP_ORDER.indexOf(a.item.group) - COMMAND_GROUP_ORDER.indexOf(b.item.group);
      return gDiff !== 0 ? gDiff : a.idx - b.idx;
    });

  const ordered = [...pinnedTop, ...scored.map((e) => e.item), ...pinnedBottom];

  // Group without splitting or dropping rank order: preserve order of first appearance.
  const sections: CommandGroupSection[] = [];
  const sectionMap = new Map<CommandGroup, CommandGroupSection>();
  for (const item of ordered) {
    let sec = sectionMap.get(item.group);
    if (!sec) {
      sec = { group: item.group, items: [] };
      sectionMap.set(item.group, sec);
      sections.push(sec);
    }
    sec.items.push(item);
  }
  return sections;
}
