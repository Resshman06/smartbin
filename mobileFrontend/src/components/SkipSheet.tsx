import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import Sheet from './Sheet';

const QUICK_REASONS = [
  'Bin blocked or no access',
  'Not full enough',
  'Bin or sensor damaged',
  'No time left',
];

type Props = {
  block: string;
  binNames: string[]; // bins of this stop that are still waiting
  onDefer: () => void;
  onRemove: (reason: string) => void;
};

export default function SkipSheet({ block, binNames, onDefer, onRemove }: Props) {
  const { colors } = useTheme();
  const [mode, setMode] = useState<'choose' | 'remove'>('choose');
  const [reason, setReason] = useState('');

  const canRemove = reason.trim().length >= 3;

  // No onClose on purpose: the driver has to pick one of the options
  if (mode === 'remove') {
    return (
      <Sheet>
        <Text style={[styles.title, { color: colors.text }]}>
          Remove {block} from route
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          A reason is required.
        </Text>

        <View style={styles.chips}>
          {QUICK_REASONS.map((r) => {
            const active = reason === r;
            return (
              <Pressable
                key={r}
                onPress={() => setReason(r)}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.chipBg : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {r}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder="Reason (required)"
          placeholderTextColor={colors.textSecondary}
          multiline
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
          ]}
        />

        <Pressable
          disabled={!canRemove}
          onPress={() => onRemove(reason)}
          style={[
            styles.primary,
            { backgroundColor: colors.primary, opacity: canRemove ? 1 : 0.4 },
          ]}
        >
          <Text style={[styles.primaryText, { color: colors.onPrimary }]}>
            Remove from route
          </Text>
        </Pressable>

        <Pressable onPress={() => setMode('choose')} style={styles.back}>
          <Text style={[styles.backText, { color: colors.textSecondary }]}>Back</Text>
        </Pressable>
      </Sheet>
    );
  }

  return (
    <Sheet>
      <Text style={[styles.title, { color: colors.text }]}>
        Why was {block} skipped?
      </Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>
        You collected a later stop first. {block} still has {binNames.join(', ')} waiting.
      </Text>

      <Pressable
        onPress={onDefer}
        style={[styles.primary, { backgroundColor: colors.primary }]}
      >
        <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Pick up later</Text>
        <Text style={[styles.hint, { color: colors.onPrimary }]}>
          Moves to the end of the route. You can change the order with Edit order.
        </Text>
      </Pressable>

      <Pressable
        onPress={() => setMode('remove')}
        style={[styles.secondary, { borderColor: colors.primary }]}
      >
        <Text style={[styles.secondaryText, { color: colors.primary }]}>
          Won't pick up
        </Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Removes it from today's route. A reason is required.
        </Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '600' },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 },
  primary: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 10 },
  primaryText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  secondary: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  secondaryText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  hint: { fontSize: 12, textAlign: 'center', marginTop: 4, opacity: 0.9 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    fontSize: 14,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  back: { paddingVertical: 10, alignItems: 'center' },
  backText: { fontSize: 14 },
});