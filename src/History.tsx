import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { addMonths, bn, Data, dateBn, direction, isoDate, money, monthBn, newestFirst, paidMonth, Tx, TxType } from './logic';
import { C, Chip, s, Stepper, TYPE } from './ui';

export function TxRow({ t, onPress }: { t: Tx; onPress: () => void }) {
  const k = TYPE[t.type];
  const detail = t.type === 'father' ? monthBn(paidMonth(t)) + ' মাসের কিস্তি' : t.type === 'loan' ? (t.loanDirection === 'repay' ? 'কর্য শোধ' : 'কর্য নেওয়া') : k.label;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, s.row, { padding: 12, opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: k.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={k.icon} size={21} color={k.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.text, { fontSize: 17, fontWeight: 'bold' }]}>{t.category}</Text>
        <Text style={s.sub}>{detail}</Text>
        <Text style={s.sub}>{dateBn(t.date)}</Text>
        {!!t.note && <Text style={s.sub}>{t.note}</Text>}
      </View>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: k.color }}>{direction(t) > 0 ? '+' : '−'}{money(t.amount)}</Text>
    </Pressable>
  );
}

export function History({ data, edit }: { data: Data; edit: (t: Tx) => void }) {
  const [type, setType] = useState<TxType | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const now = isoDate(new Date()).slice(0, 7);
  const q = query.trim().toLowerCase();
  const list = data.txs
    .filter((t) => (!type || t.type === type) && (!month || t.date.startsWith(month)) && (!q || (t.category + ' ' + t.note).toLowerCase().includes(q)))
    .sort(newestFirst);
  const total = list.reduce((a, t) => a + (type && type !== 'loan' ? t.amount : direction(t) * t.amount), 0);

  return (
    <FlatList
      data={list}
      keyExtractor={(t) => t.id}
      contentContainerStyle={[s.page, { gap: 10 }]}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => <TxRow t={item} onPress={() => edit(item)} />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <View style={s.wrap}>
            <Chip label="সব" on={!type} onPress={() => setType(null)} />
            {(Object.keys(TYPE) as TxType[]).map((t) => <Chip key={t} label={TYPE[t].label} color={TYPE[t].color} on={type === t} onPress={() => setType(t)} />)}
          </View>
          <View style={s.wrap}>
            <Chip label="সব মাস" on={!month} onPress={() => setMonth(null)} />
            <Chip label="মাস ধরে দেখুন" on={!!month} onPress={() => setMonth(month ?? now)} />
          </View>
          {month && <Stepper label={monthBn(month)} onPrev={() => setMonth(addMonths(month, -1))} onNext={() => setMonth(addMonths(month, 1))} />}
          <TextInput accessibilityLabel="খুঁজুন" style={s.input} value={query} onChangeText={setQuery} placeholder="নাম বা নোট দিয়ে খুঁজুন" placeholderTextColor="#75857C" />
          {list.length > 0 && (
            <View style={s.between}>
              <Text style={s.sub}>{bn(list.length)}টি হিসাব</Text>
              <Text style={[s.text, { fontWeight: 'bold' }]}>{type && type !== 'loan' ? 'মোট ' : 'জমা-খরচ মিলিয়ে '}{money(total)}</Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <Text style={[s.sub, { textAlign: 'center', padding: 30 }]}>
          {data.txs.length ? 'এই বাছাইয়ে কোনো হিসাব নেই' : 'এখনো কিছু লেখা হয়নি। নিচের “নতুন হিসাব” বোতামে চাপ দিন।'}
        </Text>
      }
    />
  );
}
