import { Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import Sheet from './Sheet';
import type { NavOption } from '../data/navigation';

type Props = {
  stopName: string;
  options: NavOption[];
  onPick: (option: NavOption) => void;
  onClose: () => void;
};

export default function NavAppSheet({ stopName, options, onPick, onClose }: Props) {
  const { colors } = useTheme();

  return (
    <Sheet onClose={onClose}>
      <Text style={[styles.title, { color: colors.text }]}>Open route in</Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>
        Next stop: {stopName}
      </Text>

      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => onPick(o)}
          style={[styles.option, { borderColor: colors.primary }]}
        >
          <Text style={[styles.optionText, { color: colors.primary }]}>{o.label}</Text>
        </Pressable>
      ))}

      <Pressable onPress={onClose} style={styles.cancel}>
        <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '600' },
  sub: { fontSize: 13, marginTop: 2, marginBottom: 14 },
  option: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  optionText: { fontSize: 15, fontWeight: '600' },
  cancel: { paddingVertical: 10, alignItems: 'center' },
  cancelText: { fontSize: 14 },
});