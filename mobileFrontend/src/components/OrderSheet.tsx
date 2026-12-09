import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import Sheet from './Sheet';
import type { RouteStop } from '../data/route';

type Props = {
  stops: RouteStop[]; // only the stops that are still waiting
  onMove: (block: string, direction: -1 | 1) => void;
  onClose: () => void;
};

export default function OrderSheet({ stops, onMove, onClose }: Props) {
  const { colors } = useTheme();

  return (
    <Sheet onClose={onClose}>
      <Text style={[styles.title, { color: colors.text }]}>Edit order</Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>
        Move a stop up or down. The map numbers follow this order.
      </Text>

      <ScrollView style={styles.list}>
        {stops.map((stop, i) => (
          <View
            key={stop.block}
            style={[styles.row, { borderColor: colors.border, backgroundColor: colors.background }]}
          >
            <View style={[styles.number, { backgroundColor: colors.primary }]}>
              <Text style={[styles.numberText, { color: colors.onPrimary }]}>{stop.order}</Text>
            </View>

            <View style={styles.info}>
              <Text style={[styles.name, { color: colors.text }]}>{stop.block}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {stop.bins.length} {stop.bins.length === 1 ? 'bin' : 'bins'}
              </Text>
            </View>

            <Pressable
              disabled={i === 0}
              onPress={() => onMove(stop.block, -1)}
              hitSlop={8}
              style={[styles.arrow, { borderColor: colors.border, opacity: i === 0 ? 0.3 : 1 }]}
            >
              <Text style={[styles.arrowText, { color: colors.text }]}>▲</Text>
            </Pressable>
            <Pressable
              disabled={i === stops.length - 1}
              onPress={() => onMove(stop.block, 1)}
              hitSlop={8}
              style={[
                styles.arrow,
                { borderColor: colors.border, opacity: i === stops.length - 1 ? 0.3 : 1 },
              ]}
            >
              <Text style={[styles.arrowText, { color: colors.text }]}>▼</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>

      <Pressable onPress={onClose} style={[styles.done, { backgroundColor: colors.primary }]}>
        <Text style={[styles.doneText, { color: colors.onPrimary }]}>Done</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '600' },
  sub: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  list: { flexGrow: 0, marginBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  numberText: { fontSize: 13, fontWeight: '700' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 1 },
  arrow: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  arrowText: { fontSize: 14 },
  done: { borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  doneText: { fontSize: 15, fontWeight: '600' },
});