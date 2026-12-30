import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, ToastAndroid, View } from 'react-native';
import { bn, Data, defaultData, Freq, FREQ_LABEL, isoDate, money, monthBn, monthlyShare, newId, parseBackup, setTarget, Source, targetFor } from './logic';
import { AmountField, Button, C, Card, Chip, Field, s, Title } from './ui';

const toast = (m: string) => ToastAndroid.show(m, ToastAndroid.SHORT);

export function Settings({ data, update }: { data: Data; update: (fn: (d: Data) => Data) => void }) {
  const ym = isoDate(new Date()).slice(0, 7);
  const [father, setFather] = useState(String(targetFor(data.fatherTargets, ym)));
  const [house, setHouse] = useState(String(data.householdAmount));
  const [src, setSrc] = useState<{ id?: string; name: string; amount: string; freq: Freq } | null>(null);

  const saveAmounts = () => {
    if (!(Number(father) > 0)) return Alert.alert('বাবার কিস্তির পরিমাণ লিখুন');
    update((d) => ({
      ...d,
      householdAmount: Number(house) || 0,
      fatherTargets: Number(father) === targetFor(d.fatherTargets, ym) ? d.fatherTargets : setTarget(d.fatherTargets, ym, Number(father)),
    }));
    toast('সেভ হয়েছে');
  };

  const saveSource = () => {
    if (!src) return;
    const name = src.name.trim();
    if (!name || !(Number(src.amount) > 0)) return Alert.alert('নাম ও টাকার পরিমাণ লিখুন');
    if (data.sources.some((x) => x.name === name && x.id !== src.id)) return Alert.alert('এই নামে একটি উৎস আগে থেকেই আছে');
    const next: Source = { id: src.id ?? newId(), name, amount: Number(src.amount), freq: src.freq };
    update((d) => {
      const old = d.sources.find((x) => x.id === next.id);
      return {
        ...d,
        sources: old ? d.sources.map((x) => (x.id === next.id ? next : x)) : [...d.sources, next],
        // Past income follows a renamed source, otherwise its history would look empty.
        txs: old && old.name !== name ? d.txs.map((t) => (t.type === 'income' && t.category === old.name ? { ...t, category: name } : t)) : d.txs,
      };
    });
    setSrc(null);
    toast('সেভ হয়েছে');
  };

  const removeSource = () =>
    Alert.alert('“' + src!.name + '” তালিকা থেকে বাদ দেবেন?', 'আগে লেখা হিসাব মুছবে না।', [
      { text: 'না', style: 'cancel' },
      { text: 'হ্যাঁ, বাদ দিন', style: 'destructive', onPress: () => { update((d) => ({ ...d, sources: d.sources.filter((x) => x.id !== src!.id) })); setSrc(null); } },
    ]);

  const backup = async () => {
    try {
      const f = new File(Paths.cache, 'hishabi-backup-' + isoDate(new Date()) + '.json');
      f.create({ overwrite: true });
      f.write(JSON.stringify(data));
      await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'ব্যাকআপ রাখুন' });
    } catch {
      Alert.alert('ব্যাকআপ করা যায়নি', 'একটু পরে আবার চেষ্টা করুন।');
    }
  };

  const restore = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (res.canceled) return;
      const { data: next, skipped } = parseBackup(await new File(res.assets[0].uri).text());
      Alert.alert(
        'ব্যাকআপ ফিরিয়ে আনবেন?',
        'ব্যাকআপে ' + bn(next.txs.length) + 'টি হিসাব আছে।' + (skipped ? ' ' + bn(skipped) + 'টি হিসাব নষ্ট, সেগুলো আসবে না।' : '') +
          ' এখন অ্যাপে থাকা ' + bn(data.txs.length) + 'টি হিসাব মুছে এগুলো বসবে।',
        [
          { text: 'না', style: 'cancel' },
          { text: 'হ্যাঁ, আনুন', onPress: () => {
            update(() => next);
            setFather(String(targetFor(next.fatherTargets, ym)));
            setHouse(String(next.householdAmount));
            setSrc(null);
            toast('ব্যাকআপ ফিরে এসেছে');
          } },
        ],
      );
    } catch {
      Alert.alert('ফাইলটি পড়া যায়নি', 'এই অ্যাপের ব্যাকআপ ফাইলটি বাছাই করুন।');
    }
  };

  const reset = () =>
    Alert.alert('সব হিসাব মুছবেন?', bn(data.txs.length) + 'টি হিসাব চিরতরে মুছে যাবে। আগে ব্যাকআপ রাখা ভালো।', [
      { text: 'না', style: 'cancel' },
      { text: 'হ্যাঁ, সব মুছুন', style: 'destructive', onPress: () => { update((d) => ({ ...d, txs: defaultData().txs })); toast('সব হিসাব মুছে গেছে'); } },
    ]);

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Card>
        <Title>মাসের নির্ধারিত টাকা</Title>
        <AmountField label="বাবার মাসিক কিস্তি" value={father} onChange={setFather} />
        <Text style={s.sub}>বদলালে {monthBn(ym)} থেকে নতুন পরিমাণ ধরা হবে। আগের মাস বদলাবে না।</Text>
        <AmountField label="সংসারের মাসিক খরচ" value={house} onChange={setHouse} />
        <Button label="সেভ করুন" icon="checkmark" onPress={saveAmounts} />
      </Card>

      <Card>
        <Title>আয়ের উৎস</Title>
        <Text style={s.sub}>গড়ে মাসে {money(Math.round(data.sources.reduce((a, x) => a + monthlyShare(x), 0)))} পাওয়ার কথা</Text>
        {!src && data.sources.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => setSrc({ ...x, amount: String(x.amount) })} style={[s.between, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 10 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.text, { fontWeight: 'bold' }]}>{x.name}</Text>
              <Text style={s.sub}>{FREQ_LABEL[x.freq]} {money(x.amount)}</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: C.main }}>বদলান</Text>
          </Pressable>
        ))}
        {src ? (
          <View style={{ gap: 12 }}>
            <Field label="নাম" value={src.name} onChangeText={(name) => setSrc({ ...src, name })} placeholder="যেমন: ব্যবসা" />
            <AmountField label="প্রতিবার কত টাকা পান?" value={src.amount} onChange={(amount) => setSrc({ ...src, amount })} />
            <View style={s.wrap}>
              {(Object.keys(FREQ_LABEL) as Freq[]).map((f) => <Chip key={f} label={FREQ_LABEL[f]} on={src.freq === f} onPress={() => setSrc({ ...src, freq: f })} />)}
            </View>
            <Button label="সেভ করুন" icon="checkmark" onPress={saveSource} />
            {src.id && <Button label="তালিকা থেকে বাদ দিন" icon="trash" outline color="#B3261E" onPress={removeSource} />}
            <Button label="ফিরে যান" outline onPress={() => setSrc(null)} />
          </View>
        ) : (
          <Button label="নতুন উৎস যোগ করুন" icon="add" outline onPress={() => setSrc({ name: '', amount: '', freq: 'monthly' })} />
        )}
      </Card>

      <Card>
        <Title>ব্যাকআপ</Title>
        <Text style={s.sub}>হিসাব শুধু এই ফোনেই থাকে। ফোন হারালে বা অ্যাপ মুছলে যেন হিসাব না হারায়, মাঝে মাঝে ব্যাকআপ নিয়ে নিজের ইমেইল বা WhatsApp-এ রাখুন।</Text>
        <Button label="ব্যাকআপ নিন" icon="cloud-upload" onPress={backup} />
        <Button label="ব্যাকআপ ফিরিয়ে আনুন" icon="cloud-download" outline onPress={restore} />
      </Card>

      <Button label="সব হিসাব মুছুন" icon="trash" outline color="#B3261E" onPress={reset} />
    </ScrollView>
  );
}
