import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Draft } from './EntryForm';
import { bn, Data, dateBn, fatherYear, isoDate, money, MONTHS, MonthRow, Tx } from './logic';
import { Button, C, Card, s, Stepper, TYPE } from './ui';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function status(r: MonthRow): { text: string; color: string } {
  const left = r.target - r.paid;
  if (r.paid > 0 && left === 0) return { text: 'পুরো দেওয়া হয়েছে', color: C.main };
  if (r.paid > 0 && left < 0) return { text: 'পুরো দেওয়া হয়েছে, ' + money(-left) + ' বেশি', color: C.main };
  if (r.counted || r.paid > 0) return { text: 'বাকি ' + money(left), color: TYPE.expense.color };
  return { text: '', color: C.sub };
}

export function Father({ data, add, edit }: { data: Data; add: (d: Draft) => void; edit: (t: Tx) => void }) {
  const today = isoDate(new Date());
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [busy, setBusy] = useState(false);
  const r = fatherYear(data, year, today.slice(0, 7));

  const sharePdf = async () => {
    setBusy(true);
    try {
      const rows = r.rows.map((m, i) =>
        '<tr><td>' + MONTHS[i] + '</td><td>' + (m.payments.map((p) => dateBn(p.date) + ': ' + money(p.amount) + (p.note ? ' (' + esc(p.note) + ')' : '')).join('<br>') || '-') +
        '</td><td class="n">' + money(m.paid) + '</td><td>' + status(m).text + '</td></tr>').join('');
      const html = '<html><head><meta charset="utf-8"><style>body{font-family:sans-serif;padding:28px;color:#111}h1{font-size:22px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}td,th{border:1px solid #999;padding:7px;text-align:left;vertical-align:top}.n{text-align:right;white-space:nowrap}tr{page-break-inside:avoid}</style></head><body>' +
        '<h1>বাবাকে দেওয়া কিস্তির হিসাব, ' + bn(year) + '</h1><div>মোট দেওয়া: <b>' + money(r.paid) + '</b> &nbsp; বাকি: <b>' + money(r.due) + '</b></div><div>তারিখ: ' + dateBn(today) + '</div>' +
        '<table><tr><th>মাস</th><th>কবে কত দেওয়া হয়েছে</th><th class="n">মোট</th><th>অবস্থা</th></tr>' + rows + '</table></body></html>';
      const { uri } = await Print.printToFileAsync({ html });
      const out = new File(Paths.cache, 'babar-kisti-' + year + '.pdf');
      if (out.exists) out.delete();
      await new File(uri).move(out);
      await Sharing.shareAsync(out.uri, { mimeType: 'application/pdf', dialogTitle: 'কিস্তির হিসাব পাঠান' });
    } catch {
      Alert.alert('PDF তৈরি করা যায়নি', 'একটু পরে আবার চেষ্টা করুন।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Stepper label={bn(year) + ' সাল'} onPrev={() => setYear(year - 1)} onNext={() => setYear(year + 1)} />
      <Card>
        <View style={s.between}>
          <Text style={s.text}>এ বছরের জন্য মোট দিয়েছেন</Text>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: TYPE.father.color }}>{money(r.paid)}</Text>
        </View>
        <View style={s.between}>
          <Text style={s.text}>এ পর্যন্ত বাকি</Text>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: r.due ? TYPE.expense.color : C.main }}>{money(r.due)}</Text>
        </View>
        <View style={s.between}>
          <Text style={s.text}>পুরো দেওয়া হয়েছে</Text>
          <Text style={[s.text, { fontWeight: 'bold' }]}>{bn(r.complete)} মাস</Text>
        </View>
        <Button label={busy ? 'তৈরি হচ্ছে…' : 'PDF বানিয়ে পাঠান'} icon="share-social" outline color={TYPE.father.color} disabled={busy} onPress={sharePdf} />
      </Card>

      {r.rows.map((m, i) => {
        const st = status(m);
        return (
          <Card key={m.ym} style={{ gap: 6 }}>
            <View style={s.between}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: C.ink }}>{MONTHS[i]}</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: m.paid ? TYPE.father.color : C.sub }}>{money(m.paid)}</Text>
            </View>
            {!!st.text && <Text style={{ fontSize: 15, color: st.color }}>{st.text}</Text>}
            {m.payments.map((p) => (
              <Pressable key={p.id} accessibilityRole="button" onPress={() => edit(p)} style={[s.between, { borderTopWidth: 1, borderColor: C.line, minHeight: 46 }]}>
                <Text style={[s.sub, { flex: 1 }]}>{dateBn(p.date)}{p.note ? ' · ' + p.note : ''}</Text>
                <Text style={s.text}>{money(p.amount)}</Text>
              </Pressable>
            ))}
            {m.paid < m.target && (
              <Pressable accessibilityRole="button" onPress={() => add({ type: 'father', forMonth: m.ym })} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: TYPE.father.color }}>+ এই মাসের কিস্তি লিখুন</Text>
              </Pressable>
            )}
          </Card>
        );
      })}
    </ScrollView>
  );
}
