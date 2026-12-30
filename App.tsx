import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Pressable, Text, ToastAndroid, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Draft, EntryForm } from './src/EntryForm';
import { Father } from './src/Father';
import { History } from './src/History';
import { Home } from './src/Home';
import { Settings } from './src/Settings';
import { useStore } from './src/store';
import { Button, C, Icon, s } from './src/ui';

const TABS = [
  { key: 'home', label: 'হোম', title: 'হিসাবী', icon: 'home' },
  { key: 'history', label: 'সব হিসাব', title: 'সব হিসাব', icon: 'list' },
  { key: 'father', label: 'বাবার কিস্তি', title: 'বাবার কিস্তি', icon: 'heart' },
  { key: 'settings', label: 'সেটিংস', title: 'সেটিংস', icon: 'settings' },
] as const satisfies readonly { key: string; label: string; title: string; icon: Icon }[];
type Tab = (typeof TABS)[number]['key'];

function Main() {
  const insets = useSafeAreaInsets();
  const { data, failed, load, update } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (draft) setDraft(null);
      else if (tab !== 'home') setTab('home');
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [draft, tab]);

  const done = (msg: string) => {
    setDraft(null);
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: C.main, paddingTop: insets.top }}>
        <View style={[s.row, { minHeight: 64, paddingHorizontal: draft ? 4 : 16 }]}>
          {draft && (
            <Pressable accessibilityRole="button" accessibilityLabel="ফিরে যান" onPress={() => setDraft(null)} style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="arrow-back" size={26} color="#fff" />
            </Pressable>
          )}
          <Text style={{ color: '#fff', fontSize: !draft && tab === 'home' ? 32 : 24, fontWeight: 'bold' }}>
            {draft ? (draft.id ? 'হিসাব ঠিক করুন' : 'নতুন হিসাব') : TABS.find((t) => t.key === tab)!.title}
          </Text>
        </View>
      </View>

      {failed ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
          <Text style={[s.text, { textAlign: 'center' }]}>হিসাব খোলা যায়নি। আপনার তথ্য মোছা হয়নি।</Text>
          <Button label="আবার চেষ্টা করুন" onPress={load} />
        </View>
      ) : !data ? (
        <ActivityIndicator style={{ flex: 1 }} size="large" color={C.main} />
      ) : draft ? (
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
          <EntryForm
            data={data}
            draft={draft}
            onSave={(t) => {
              update((d) => ({ ...d, txs: d.txs.some((x) => x.id === t.id) ? d.txs.map((x) => (x.id === t.id ? t : x)) : [...d.txs, t] }));
              done('সেভ হয়েছে');
            }}
            onDelete={(id) => {
              update((d) => ({ ...d, txs: d.txs.filter((x) => x.id !== id) }));
              done('মুছে ফেলা হয়েছে');
            }}
          />
        </View>
      ) : (
        <>
          <View style={{ flex: 1 }}>
            {tab === 'home' && <Home data={data} add={setDraft} />}
            {tab === 'history' && <History data={data} edit={setDraft} />}
            {tab === 'father' && <Father data={data} add={setDraft} edit={setDraft} />}
            {tab === 'settings' && <Settings data={data} update={update} />}
            {(tab === 'home' || tab === 'history') && (
              <View style={{ position: 'absolute', bottom: 16, left: 16, right: 16 }}>
                <Button label="নতুন হিসাব" icon="add" onPress={() => setDraft({ type: 'income' })} />
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderColor: C.line, paddingBottom: insets.bottom }}>
            {TABS.map((t) => (
              <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} onPress={() => setTab(t.key)} style={{ flex: 1, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Ionicons name={tab === t.key ? t.icon : (`${t.icon}-outline` as Icon)} size={24} color={tab === t.key ? C.main : C.sub} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 13, fontWeight: tab === t.key ? 'bold' : 'normal', color: tab === t.key ? C.main : C.sub }}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
