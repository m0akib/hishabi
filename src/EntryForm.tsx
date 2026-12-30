import { Ionicons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { addMonths, Data, dateBn, debts, FATHER, HOUSEHOLD, isoDate, money, monthBn, newId, paidMonth, parseDate, targetFor, Tx, TxType } from './logic';
import { AmountField, Button, C, Chip, Field, s, Stepper, TYPE } from './ui';

export type Draft = Partial<Tx> & { type: TxType };

export function EntryForm({ data, draft, onSave, onDelete }: {
  data: Data; draft: Draft; onSave: (t: Tx) => void; onDelete: (id: string) => void;
}) {
  const today = isoDate(new Date());
  const [type, setType] = useState(draft.type);
  const [amount, setAmount] = useState(draft.amount ? String(draft.amount) : '');
  const [date, setDate] = useState(draft.date ?? today);
  const [category, setCategory] = useState(draft.category ?? '');
  const [note, setNote] = useState(draft.note ?? '');
  const [forMonth, setForMonth] = useState(draft.forMonth ?? (draft.date ?? today).slice(0, 7));
  const [loanDirection, setLoanDirection] = useState(draft.loanDirection ?? 'borrow');
  const color = TYPE[type].color;

  const others = data.txs.filter((t) => t.id !== draft.id);
  const target = targetFor(data.fatherTargets, forMonth);
  const paid = others.filter((t) => t.type === 'father' && paidMonth(t) === forMonth).reduce((a, t) => a + t.amount, 0);
  const left = target - paid;
  const owed = debts(others).filter((d) => d.amount > 0);

  const changeType = (t: TxType) => {
    setType(t);
    setAmount('');
    setCategory('');
  };
  const pick = (name: string, n: number) => {
    setCategory(name);
    setAmount(n > 0 ? String(n) : '');
  };
  const pickDate = () =>
    DateTimePickerAndroid.open({
      value: parseDate(date),
      mode: 'date',
      maximumDate: new Date(),
      positiveButton: { label: 'ঠিক আছে' },
      negativeButton: { label: 'বাতিল' },
      onValueChange: (_, d) => setDate(isoDate(d)),
    });

  const save = () => {
    const n = Number(amount);
    if (!(n > 0)) return Alert.alert('টাকার পরিমাণ লিখুন');
    const name = type === 'father' ? FATHER : category.trim();
    if (!name) return Alert.alert(type === 'loan' ? 'কার সাথে কর্য, তার নাম লিখুন' : type === 'income' ? 'কোথা থেকে পেলেন, তা লিখুন' : 'কিসে খরচ হলো, তা লিখুন');
    onSave({
      id: draft.id ?? newId(),
      createdAt: draft.createdAt ?? Date.now(),
      type, amount: n, date, category: name, note: note.trim(),
      ...(type === 'father' ? { forMonth } : {}),
      ...(type === 'loan' ? { loanDirection } : {}),
    });
  };

  const known = type === 'income' ? data.sources.map((x) => ({ name: x.name, amount: x.amount })) : [{ name: HOUSEHOLD, amount: data.householdAmount }];

  return (
    <ScrollView contentContainerStyle={[s.page, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <View style={s.wrap}>
        {(Object.keys(TYPE) as TxType[]).map((t) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            accessibilityState={{ selected: t === type }}
            onPress={() => t !== type && changeType(t)}
            style={[s.btn, { flexBasis: '47%', flexGrow: 1, borderColor: TYPE[t].color, backgroundColor: t === type ? TYPE[t].color : C.card }]}>
            <Ionicons name={TYPE[t].icon} size={20} color={t === type ? '#fff' : TYPE[t].color} />
            <Text style={[s.btnText, { color: t === type ? '#fff' : TYPE[t].color }]}>{TYPE[t].label}</Text>
          </Pressable>
        ))}
      </View>

      {(type === 'income' || type === 'expense') && (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>{type === 'income' ? 'কোথা থেকে পেলেন?' : 'কিসে খরচ হলো?'}</Text>
          <View style={s.wrap}>
            {known.map((k) => <Chip key={k.name} label={k.name} color={color} on={category === k.name} onPress={() => pick(k.name, k.amount)} />)}
          </View>
          <Field label="অথবা নিজে লিখুন" value={category} onChangeText={setCategory} placeholder={type === 'income' ? 'যেমন: হাদিয়া' : 'যেমন: ওষুধ, যাতায়াত'} />
        </View>
      )}

      {type === 'father' && (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>কোন মাসের কিস্তি?</Text>
          <Stepper label={monthBn(forMonth)} onPrev={() => setForMonth(addMonths(forMonth, -1))} onNext={() => setForMonth(addMonths(forMonth, 1))} />
          <Text style={s.sub}>
            {left > 0 ? 'এই মাসের ' + money(target) + ' থেকে বাকি ' + money(left) : 'এই মাসের কিস্তি পুরো দেওয়া হয়েছে'}
          </Text>
          {left > 0 && <View style={s.wrap}><Chip label={'বাকি পুরোটা ' + money(left)} color={color} on={Number(amount) === left} onPress={() => setAmount(String(left))} /></View>}
        </View>
      )}

      {type === 'loan' && (
        <View style={{ gap: 8 }}>
          <View style={s.wrap}>
            <Chip label="কর্য নিলাম" color={color} on={loanDirection === 'borrow'} onPress={() => setLoanDirection('borrow')} />
            <Chip label="কর্য শোধ করলাম" color={color} on={loanDirection === 'repay'} onPress={() => setLoanDirection('repay')} />
          </View>
          {owed.length > 0 && (
            <View style={s.wrap}>
              {owed.map((d) => (
                <Chip key={d.name} label={d.name + ' (বাকি ' + money(d.amount) + ')'} color={color} on={category === d.name}
                  onPress={() => (loanDirection === 'repay' ? pick(d.name, d.amount) : setCategory(d.name))} />
              ))}
            </View>
          )}
          <Field label={loanDirection === 'borrow' ? 'কার কাছ থেকে নিলেন?' : 'কাকে শোধ করলেন?'} value={category} onChangeText={setCategory} placeholder="যেমন: করিম ভাই" />
        </View>
      )}

      <AmountField label="কত টাকা?" value={amount} onChange={setAmount} big />

      <View style={{ gap: 6 }}>
        <Text style={s.label}>কোন তারিখে?</Text>
        <Pressable accessibilityRole="button" onPress={pickDate} style={[s.input, s.between]}>
          <Text style={{ fontSize: 18, color: C.ink }}>{dateBn(date)}{date === today ? ' (আজ)' : ''}</Text>
          <Ionicons name="calendar" size={22} color={color} />
        </Pressable>
      </View>

      <Field label="নোট (না লিখলেও চলবে)" value={note} onChangeText={setNote} placeholder={type === 'father' ? 'যেমন: প্রথম অংশ' : 'কিছু মনে রাখার থাকলে লিখুন'} />

      <Button label="সেভ করুন" icon="checkmark" color={color} onPress={save} />
      {draft.id && (
        <Button
          label="মুছে ফেলুন" icon="trash" color="#B3261E" outline
          onPress={() => Alert.alert('এই হিসাবটি মুছবেন?', dateBn(draft.date!) + ', ' + money(draft.amount!), [
            { text: 'না', style: 'cancel' },
            { text: 'হ্যাঁ, মুছুন', style: 'destructive', onPress: () => onDelete(draft.id!) },
          ])}
        />
      )}
    </ScrollView>
  );
}
