// Pure calculations and Bangla formatting. No React Native imports, so it can be unit tested with plain Node.

export type TxType = 'income' | 'father' | 'expense' | 'loan';
export type Freq = 'weekly' | 'monthly' | 'quarterly' | 'other';

export type Tx = {
  id: string;
  type: TxType;
  amount: number;
  /** YYYY-MM-DD: the day the money moved */
  date: string;
  category: string;
  note: string;
  createdAt: number;
  /** YYYY-MM: which month's instalment this pays (father only) */
  forMonth?: string;
  loanDirection?: 'borrow' | 'repay';
};

export type Source = { id: string; name: string; amount: number; freq: Freq };
export type Target = { from: string; amount: number };

export type Data = {
  version: 3;
  txs: Tx[];
  sources: Source[];
  /** Sorted by `from`. A change applies from that month on, so old months keep their old target. */
  fatherTargets: Target[];
  householdAmount: number;
};

export const FREQ_LABEL: Record<Freq, string> = {
  weekly: 'প্রতি সপ্তাহে',
  monthly: 'প্রতি মাসে',
  quarterly: 'তিন মাস পরপর',
  other: 'অনিয়মিত',
};

export const HOUSEHOLD = 'সংসারের খরচ';
export const FATHER = 'বাবাকে কিস্তি';

export function defaultData(): Data {
  return {
    version: 3,
    txs: [],
    sources: [
      { id: 'imamoti', name: 'ইমামতি', amount: 5000, freq: 'monthly' },
      { id: 'moktob', name: 'মক্তব বেতন', amount: 18900, freq: 'quarterly' },
      { id: 'madrasa', name: 'মাদ্রাসা শিক্ষকতা', amount: 500, freq: 'weekly' },
      { id: 'company', name: 'কোম্পানির মাল বিক্রি', amount: 3000, freq: 'monthly' },
      { id: 'tuition', name: 'টিউশনি', amount: 800, freq: 'monthly' },
      { id: 'bhata', name: 'প্রতিবন্ধী ভাতা', amount: 3000, freq: 'quarterly' },
    ],
    fatherTargets: [{ from: '0000-00', amount: 14000 }],
    householdAmount: 4000,
  };
}

const BN = '০১২৩৪৫৬৭৮৯';
export const bn = (v: string | number) => String(v).replace(/\d/g, (d) => BN[Number(d)]);

/** Accepts Bangla or English digits and returns English digits with at most one decimal point. */
export function cleanAmount(s: string): string {
  const en = s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d))).replace(/[^\d.]/g, '');
  const [whole, ...rest] = en.split('.');
  return (rest.length ? whole + '.' + rest.join('').slice(0, 2) : whole).slice(0, 12);
}

/** South Asian grouping (1,68,000). Done by hand because Intl support varies on old phones. */
export function money(n: number): string {
  const abs = Math.round(Math.abs(n) * 100) / 100;
  const [w, f] = String(abs).split('.');
  const last3 = w.slice(-3);
  const head = w.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return (n < 0 && abs > 0 ? '-' : '') + '৳' + bn((head ? head + ',' : '') + last3 + (f ? '.' + f : ''));
}

export const MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const dateBn = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return bn(d) + ' ' + MONTHS[m - 1] + ' ' + bn(y);
};
export const monthBn = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] + ' ' + bn(ym.slice(0, 4));
export function addMonths(ym: string, n: number): string {
  const t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return Math.floor(t / 12) + '-' + pad((t % 12) + 1);
}

const sum = (txs: Tx[]) => txs.reduce((s, t) => s + t.amount, 0);
export const paidMonth = (t: Tx) => t.forMonth ?? t.date.slice(0, 7);

/** +1 when the entry adds cash in hand, -1 when it removes it. */
export const direction = (t: Tx) =>
  t.type === 'income' || (t.type === 'loan' && t.loanDirection !== 'repay') ? 1 : -1;

export function totals(txs: Tx[]) {
  const of = (type: TxType) => sum(txs.filter((t) => t.type === type));
  const borrowed = sum(txs.filter((t) => t.type === 'loan' && t.loanDirection !== 'repay'));
  const repaid = of('loan') - borrowed;
  return {
    income: of('income'),
    expense: of('expense'),
    father: of('father'),
    borrowed,
    repaid,
    balance: txs.reduce((s, t) => s + direction(t) * t.amount, 0),
    debt: borrowed - repaid,
  };
}

/** What is still owed to each person, largest first. Negative means more was repaid than recorded as borrowed. */
export function debts(txs: Tx[]): { name: string; amount: number }[] {
  const m = new Map<string, number>();
  for (const t of txs)
    if (t.type === 'loan') m.set(t.category, (m.get(t.category) ?? 0) + direction(t) * t.amount);
  return [...m]
    .map(([name, amount]) => ({ name, amount }))
    .filter((d) => Math.abs(d.amount) >= 0.01)
    .sort((a, b) => b.amount - a.amount);
}

export const monthlyShare = (s: Source) =>
  s.freq === 'monthly' ? s.amount : s.freq === 'weekly' ? s.amount * 4 : s.freq === 'quarterly' ? s.amount / 3 : 0;

export function sourceStatus(s: Source, txs: Tx[], ym: string): { done: boolean; text: string } {
  const mine = txs.filter((t) => t.type === 'income' && t.category === s.name);
  const got = sum(mine.filter((t) => t.date.startsWith(ym)));
  if (s.freq === 'quarterly') {
    const last = mine.map((t) => t.date).sort().pop();
    if (!last) return { done: false, text: 'এখনো পাওয়া লেখা হয়নি' };
    const next = addMonths(last.slice(0, 7), 3);
    return { done: next > ym, text: 'শেষ পেয়েছেন ' + dateBn(last) + ', পরের বার ' + monthBn(next) };
  }
  if (got === 0) return { done: false, text: 'এ মাসে এখনো পাননি' };
  const full = s.freq === 'other' || got >= monthlyShare(s);
  return { done: full, text: 'এ মাসে পেয়েছেন ' + money(got) };
}

export function targetFor(targets: Target[], ym: string): number {
  let a = targets[0]?.amount ?? 0;
  for (const t of targets) if (t.from <= ym) a = t.amount;
  return a;
}

export function setTarget(targets: Target[], ym: string, amount: number): Target[] {
  return [...targets.filter((t) => t.from < ym), { from: ym, amount }];
}

export type MonthRow = { ym: string; target: number; paid: number; payments: Tx[]; counted: boolean };

/**
 * Twelve instalment rows for a year. A month counts toward the arrears only from the first
 * recorded instalment up to the current month: months before the app was in use, and
 * months that have not arrived yet, are not shown as unpaid.
 */
export function fatherYear(data: Data, year: number, nowYm: string) {
  const all = data.txs.filter((t) => t.type === 'father');
  const first = all.map(paidMonth).sort()[0];
  const start = first && first < nowYm ? first : nowYm;
  const rows: MonthRow[] = MONTHS.map((_, i) => {
    const ym = year + '-' + pad(i + 1);
    const payments = all.filter((t) => paidMonth(t) === ym).sort((a, b) => a.date.localeCompare(b.date));
    return { ym, target: targetFor(data.fatherTargets, ym), paid: sum(payments), payments, counted: ym >= start && ym <= nowYm };
  });
  const due = rows.reduce((s, r) => s + (r.counted ? Math.max(0, r.target - r.paid) : 0), 0);
  return {
    rows,
    due,
    paid: rows.reduce((s, r) => s + r.paid, 0),
    complete: rows.filter((r) => r.paid > 0 && r.paid >= r.target).length,
  };
}

export const newestFirst = (a: Tx, b: Tx) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const validDate = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return isoDate(parseDate(s)) === s;
};
const validMonth = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/** Reads this app's backup, and also the JSON backup made by the original web page. Throws if it is neither. */
export function parseBackup(text: string): { data: Data; skipped: number } {
  const raw = JSON.parse(text);
  const list = Array.isArray(raw) ? raw : (raw?.txs ?? raw?.transactions);
  if (!Array.isArray(list)) throw new Error('not a backup');
  const data = defaultData();
  const seen = new Set<string>();
  for (const t of list) {
    const amount = Number(t?.amount);
    if (!['income', 'father', 'expense', 'loan'].includes(t?.type) || !(amount > 0) || !isFinite(amount) || !validDate(t.date)) continue;
    let id = String(t.id ?? newId());
    if (seen.has(id)) id = newId();
    seen.add(id);
    data.txs.push({
      id,
      type: t.type,
      amount,
      date: t.date,
      category: String(t.category ?? '').trim() || 'অন্যান্য',
      note: String(t.note ?? ''),
      createdAt: Number(t.createdAt) || 0,
      ...(t.type === 'father' ? { forMonth: validMonth(t.forMonth) ? t.forMonth : t.date.slice(0, 7) } : {}),
      ...(t.type === 'loan' ? { loanDirection: t.loanDirection === 'repay' ? 'repay' as const : 'borrow' as const } : {}),
    });
  }
  const okSource = (s: any) => s && typeof s.name === 'string' && s.name.trim() && Number(s.amount) >= 0;
  if (Array.isArray(raw?.sources)) {
    data.sources = raw.sources.filter(okSource).map((s: any) => ({
      id: String(s.id ?? newId()), name: s.name.trim(), amount: Number(s.amount), freq: s.freq in FREQ_LABEL ? s.freq : 'other',
    }));
  } else if (Array.isArray(raw?.customIncomePresets)) {
    const map: Record<string, Freq> = { 'মাসিক': 'monthly', 'সাপ্তাহিক': 'weekly', 'ত্রৈমাসিক': 'quarterly' };
    for (const s of raw.customIncomePresets.filter(okSource))
      data.sources.push({ id: String(s.id ?? newId()), name: s.name.trim(), amount: Number(s.amount), freq: map[s.freq] ?? 'other' });
  }
  if (Array.isArray(raw?.fatherTargets)) {
    const ts = raw.fatherTargets.filter((t: any) => typeof t?.from === 'string' && Number(t.amount) > 0);
    if (ts.length) data.fatherTargets = ts.map((t: any) => ({ from: t.from, amount: Number(t.amount) })).sort((a: Target, b: Target) => a.from.localeCompare(b.from));
  }
  if (Number(raw?.householdAmount) >= 0 && raw?.householdAmount != null) data.householdAmount = Number(raw.householdAmount);
  return { data, skipped: list.length - data.txs.length };
}
