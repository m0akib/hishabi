import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Draft } from './EntryForm';
import { Data, debts, FREQ_LABEL, isoDate, money, monthBn, paidMonth, sourceStatus, targetFor, totals } from './logic';
import { Bar, Button, C, Card, s, Title, TYPE } from './ui';

export function Home({ data, add }: { data: Data; add: (d: Draft) => void }) {
  const ym = isoDate(new Date()).slice(0, 7);
  const all = totals(data.txs);
  const month = totals(data.txs.filter((t) => t.date.startsWith(ym)));
  const target = targetFor(data.fatherTargets, ym);
  const paid = data.txs.filter((t) => t.type === 'father' && paidMonth(t) === ym).reduce((a, t) => a + t.amount, 0);
  const owed = debts(data.txs);

  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={[s.card, { backgroundColor: C.main, borderColor: C.main, gap: 2 }]}>
        <Text style={{ color: '#D6EFE4', fontSize: 17 }}>{all.balance >= 0 ? 'হাতে জমা আছে' : 'হিসাবে ঘাটতি আছে'}</Text>
        <Text style={{ color: '#fff', fontSize: 38, fontWeight: 'bold' }} numberOfLines={1} adjustsFontSizeToFit>{money(all.balance)}</Text>
        <Text style={{ color: '#D6EFE4', fontSize: 15 }}>কর্যের টাকাসহ, এ পর্যন্ত সব হিসাব মিলিয়ে</Text>
      </View>

      <Card>
        <Title>{monthBn(ym)}</Title>
        {([['income', 'মোট আয়', month.income], ['expense', 'মোট খরচ', month.expense], ['father', 'বাবাকে দিয়েছেন', month.father]] as const).map(([t, label, n]) => (
          <View key={t} style={s.between}>
            <Text style={s.text}>{label}</Text>
            <Text style={{ fontSize: 19, fontWeight: 'bold', color: TYPE[t].color }}>{money(n)}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Title>বাবার এ মাসের কিস্তি</Title>
        <View style={s.between}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: TYPE.father.color }}>{money(paid)}</Text>
          <Text style={s.sub}>মোট {money(target)}</Text>
        </View>
        <Bar ratio={target ? paid / target : 0} color={TYPE.father.color} />
        {paid < target
          ? <>
              <Text style={s.text}>আর বাকি {money(target - paid)}</Text>
              <Button label="কিস্তি দিলাম" icon="heart" color={TYPE.father.color} onPress={() => add({ type: 'father' })} />
            </>
          : <Text style={s.text}>এ মাসের কিস্তি পুরো দেওয়া হয়েছে</Text>}
      </Card>

      <Card>
        <View style={s.between}>
          <Title>কর্য বাকি</Title>
          <Text style={{ fontSize: 22, fontWeight: 'bold', color: TYPE.loan.color }}>{money(Math.max(0, all.debt))}</Text>
        </View>
        {owed.length === 0 && <Text style={s.sub}>এখন কারো কাছে কর্য নেই</Text>}
        {owed.map((d) => (
          <View key={d.name} style={s.between}>
            <Text style={[s.text, { flex: 1 }]}>{d.name}</Text>
            <Text style={[s.text, { fontWeight: 'bold' }]}>{d.amount > 0 ? money(d.amount) : 'বেশি শোধ ' + money(-d.amount)}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 0 }}>
        <Title>কোথা থেকে কত পাওয়ার কথা</Title>
        <Text style={[s.sub, { marginBottom: 6 }]}>টাকা পেলে সেই নামের ওপর চাপ দিন</Text>
        {data.sources.map((x) => {
          const st = sourceStatus(x, data.txs, ym);
          return (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => add({ type: 'income', category: x.name, amount: x.amount })}
              style={({ pressed }) => [s.row, { paddingVertical: 12, borderTopWidth: 1, borderColor: C.line, opacity: pressed ? 0.6 : 1 }]}>
              <Ionicons name={st.done ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={st.done ? C.main : '#8A9A91'} />
              <View style={{ flex: 1 }}>
                <Text style={[s.text, { fontSize: 17, fontWeight: 'bold' }]}>{x.name}</Text>
                <Text style={s.sub}>{FREQ_LABEL[x.freq]} {money(x.amount)}</Text>
                <Text style={[s.sub, st.done && { color: C.main }]}>{st.text}</Text>
              </View>
              <Ionicons name="add" size={26} color={C.main} />
            </Pressable>
          );
        })}
      </Card>
    </ScrollView>
  );
}
