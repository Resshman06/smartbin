import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { mockBins, getLevel, LEVEL_LABEL, type Bin } from '../data/bins';

export default function Index() {
  const { mode, colors, toggleTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const bins = [...mockBins].sort((a, b) => b.fill - a.fill);
  const needPickup = bins.filter((b) => getLevel(b.fill) === 'full').length;

  const renderBin = ({ item }: { item: Bin }) => {
    const level = getLevel(item.fill);
    const status = colors.status[level];

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.row}>
          <Text style={[styles.binName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.percent, { color: status.main }]}>{item.fill}%</Text>
        </View>

        <View style={[styles.track, { backgroundColor: colors.track }]}>
          <View
            style={[
              styles.bar,
              { width: `${item.fill}%`, backgroundColor: status.main },
            ]}
          />
        </View>

        <View style={[styles.badge, { backgroundColor: status.labelBg }]}>
          <Text style={[styles.badgeText, { color: status.labelText }]}>
            {LEVEL_LABEL[level]}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.header, paddingTop: insets.top + 12 },
        ]}
      >
        <View style={styles.row}>
          <View>
            <Text style={[styles.headerSub, { color: colors.headerSubtext }]}>
              Today's route
            </Text>
            <Text style={[styles.headerTitle, { color: colors.headerText }]}>
              Bin status
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/login')}
              style={[styles.toggle, { borderColor: colors.headerSubtext }]}
            >
              <Text style={[styles.toggleText, { color: colors.headerText }]}>
                Log in
              </Text>
            </Pressable>

            <Pressable
              onPress={toggleTheme}
              style={[styles.toggle, { borderColor: colors.headerSubtext }]}
            >
              <Text style={[styles.toggleText, { color: colors.headerText }]}>
                {mode === 'dark' ? 'Light mode' : 'Dark mode'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <FlatList
        data={bins}
        keyExtractor={(item) => item.id}
        renderItem={renderBin}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.chips}>
            <View style={[styles.chip, { backgroundColor: colors.chipBg }]}>
              <Text style={[styles.chipLabel, { color: colors.textSecondary }]}>
                Need pickup
              </Text>
              <Text style={[styles.chipValue, { color: colors.text }]}>
                {needPickup}
              </Text>
            </View>
            <View style={[styles.chip, { backgroundColor: colors.chipBg }]}>
              <Text style={[styles.chipLabel, { color: colors.textSecondary }]}>
                Total bins
              </Text>
              <Text style={[styles.chipValue, { color: colors.text }]}>
                {bins.length}
              </Text>
            </View>
          </View>
        }
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          onPress={() => router.push('/route')}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
            Start route
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14 },
  headerSub: { fontSize: 12 },
  headerTitle: { fontSize: 24, fontWeight: '600' },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggle: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleText: { fontSize: 12 },
  list: { padding: 16, paddingBottom: 8 },
  chips: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  chip: { flex: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  chipLabel: { fontSize: 12 },
  chipValue: { fontSize: 22, fontWeight: '600' },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  binName: { fontSize: 16 },
  percent: { fontSize: 20, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, marginTop: 10, marginBottom: 10 },
  bar: { height: 8, borderRadius: 4 },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
});