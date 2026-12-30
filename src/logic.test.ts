import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from './logic.ts';

const tx = (p: Partial<L.Tx>): L.Tx => ({ id: L.newId(), type: 'income', amount: 1, date: '2026-12-01', category: 'x', note: '', createdAt: 0, ...p });

test('money and digits', () => {
  assert.equal(L.money(168000), '৳১,৬৮,০০০');
  assert.equal(L.money(12345678), '৳১,২৩,৪৫,৬৭৮');
  assert.equal(L.money(999), '৳৯৯৯');
  assert.equal(L.money(-1500.5), '-৳১,৫০০.৫');
  assert.equal(L.cleanAmount('১৪,০০০'), '14000');
  assert.equal(L.cleanAmount('12.5.7'), '12.57');
});

test('default sources add up per month', () => {
  assert.equal(L.defaultData().sources.reduce((s, x) => s + L.monthlyShare(x), 0), 18100);
});

test('balance and debts', () => {
  const txs = [
    tx({ amount: 5000 }), tx({ type: 'expense', amount: 1000 }), tx({ type: 'father', amount: 3000 }),
    tx({ type: 'loan', loanDirection: 'borrow', amount: 2000, category: 'করিম' }),
    tx({ type: 'loan', loanDirection: 'repay', amount: 500, category: 'করিম' }),
    tx({ type: 'loan', loanDirection: 'borrow', amount: 300, category: 'রহিম' }),
  ];
  assert.equal(L.totals(txs).balance, 2800);
  assert.equal(L.totals(txs).debt, 1800);
  assert.deepEqual(L.debts(txs), [{ name: 'করিম', amount: 1500 }, { name: 'রহিম', amount: 300 }]);
});

test('father: late payment counts for its own month, future and earlier months are not due', () => {
  const d = L.defaultData();
  d.txs = [
    tx({ type: 'father', amount: 14000, date: '2026-10-05', forMonth: '2026-10' }),
    tx({ type: 'father', amount: 4000, date: '2026-11-05', forMonth: '2026-11' }),
    tx({ type: 'father', amount: 5000, date: '2026-12-02', forMonth: '2026-11' }),
  ];
  const r = L.fatherYear(d, 2026, '2026-12');
  assert.equal(r.rows[10].paid, 9000);
  assert.equal(r.due, 5000 + 14000);
  assert.equal(r.complete, 1);
  assert.equal(L.fatherYear(d, 2027, '2026-12').due, 0);
});

test('changing the target leaves earlier months alone', () => {
  const t = L.setTarget(L.defaultData().fatherTargets, '2027-01', 15000);
  assert.equal(L.targetFor(t, '2026-12'), 14000);
  assert.equal(L.targetFor(t, '2027-05'), 15000);
  assert.equal(L.setTarget(t, '2027-01', 16000).length, 2);
});

test('months and source status', () => {
  assert.equal(L.addMonths('2026-12', 1), '2027-01');
  assert.equal(L.addMonths('2026-01', -1), '2025-12');
  const [imam, moktob, madrasa] = L.defaultData().sources;
  const txs = [tx({ category: 'মক্তব বেতন', amount: 18900, date: '2026-10-31' }), tx({ category: 'মাদ্রাসা শিক্ষকতা', amount: 500 })];
  assert.equal(L.sourceStatus(moktob, txs, '2026-12').done, true);
  assert.equal(L.sourceStatus(moktob, txs, '2027-01').done, false);
  assert.equal(L.sourceStatus(madrasa, txs, '2026-12').done, false);
  assert.equal(L.sourceStatus(imam, txs, '2026-12').done, false);
});

test('backup round trip, web page backup, bad files', () => {
  const d = L.defaultData();
  d.txs = [tx({ type: 'father', forMonth: '2026-11' }), tx({ type: 'loan', loanDirection: 'repay' })];
  assert.deepEqual(L.parseBackup(JSON.stringify(d)), { data: d, skipped: 0 });
  const web = L.parseBackup(JSON.stringify({ version: 2, transactions: [
    { id: 'a', type: 'father', amount: 7000, date: '2026-11-03', category: 'c', note: '' },
    { id: 'b', type: 'income', amount: 'abc', date: '2026-11-03' },
    { id: 'c', type: 'income', amount: 5, date: '2026-13-40' },
  ], customIncomePresets: [{ id: 'p', name: 'ব্যবসা', amount: 100, freq: 'মাসিক' }] }));
  assert.equal(web.data.txs[0].forMonth, '2026-11');
  assert.equal(web.skipped, 2);
  assert.equal(web.data.sources.at(-1)?.freq, 'monthly');
  assert.throws(() => L.parseBackup('{"a":1}'));
  assert.throws(() => L.parseBackup('hello'));
});
