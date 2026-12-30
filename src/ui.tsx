import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { bn, cleanAmount, TxType } from './logic';

export type Icon = keyof typeof Ionicons.glyphMap;

export const C = {
  bg: '#EFF4F1', card: '#FFFFFF', ink: '#14231C', sub: '#52635A', line: '#D5DFD9',
  main: '#04694D', mainSoft: '#DDF0E7',
};

export const TYPE: Record<TxType, { label: string; color: string; soft: string; icon: Icon }> = {
  income: { label: 'আয়', color: '#04694D', soft: '#DDF0E7', icon: 'arrow-down' },
  father: { label: 'বাবাকে কিস্তি', color: '#1D4FA8', soft: '#E1EAF9', icon: 'heart' },
  expense: { label: 'খরচ', color: '#B3261E', soft: '#FBE5E3', icon: 'cart' },
  loan: { label: 'কর্য', color: '#8F5200', soft: '#FBEBD0', icon: 'people' },
};

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}

export function Button({ label, icon, onPress, color = C.main, outline, disabled }: {
  label: string; icon?: Icon; onPress: () => void; color?: string; outline?: boolean; disabled?: boolean;
}) {
  const fg = outline ? color : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { borderColor: color, backgroundColor: outline ? C.card : color, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 },
      ]}>
      {icon && <Ionicons name={icon} size={22} color={fg} />}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, color = C.main, onPress }: { label: string; on?: boolean; color?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={[s.chip, on && { backgroundColor: color, borderColor: color }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...p }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor="#75857C" {...p} style={[s.input, p.style]} />
    </View>
  );
}

/** Shows Bangla digits, accepts Bangla or English ones, and reports plain English digits. */
export function AmountField({ label, value, onChange, big }: { label: string; value: string; onChange: (v: string) => void; big?: boolean }) {
  return (
    <Field
      label={label}
      value={bn(value)}
      onChangeText={(t) => onChange(cleanAmount(t))}
      keyboardType="decimal-pad"
      placeholder="০"
      style={big ? { fontSize: 30, fontWeight: 'bold', minHeight: 68 } : undefined}
    />
  );
}

export function Stepper({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  return (
    <View style={s.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel="আগের" onPress={onPrev} style={s.stepBtn}>
        <Ionicons name="chevron-back" size={26} color={C.main} />
      </Pressable>
      <Text style={s.stepText}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="পরের" onPress={onNext} style={s.stepBtn}>
        <Ionicons name="chevron-forward" size={26} color={C.main} />
      </Pressable>
    </View>
  );
}

export function Bar({ ratio, color }: { ratio: number; color: string }) {
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden' }}>
      <View style={{ height: 12, width: (Math.min(1, Math.max(0, ratio)) * 100 + '%') as '0%', backgroundColor: color }} />
    </View>
  );
}

export const s = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 110 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line },
  title: { fontSize: 19, fontWeight: 'bold', color: C.ink },
  text: { fontSize: 16, color: C.ink },
  sub: { fontSize: 15, color: C.sub },
  label: { fontSize: 16, fontWeight: 'bold', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  btn: { minHeight: 54, borderRadius: 14, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  btnText: { fontSize: 18, fontWeight: 'bold', flexShrink: 1, textAlign: 'center' },
  chip: { minHeight: 46, justifyContent: 'center', borderRadius: 23, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 16, paddingVertical: 6 },
  chipText: { fontSize: 16, color: C.ink },
  input: { minHeight: 54, borderWidth: 1.5, borderColor: '#A9B9B0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, fontSize: 18, color: C.ink, backgroundColor: C.card },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line },
  stepBtn: { width: 56, height: 54, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: 'bold', color: C.ink },
  divider: { height: 1, backgroundColor: C.line },
});
