import { View, Text, ScrollView, Pressable, Linking, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { getLevel, LEVEL_LABEL } from '../data/bins';
import { mockRoute, type RouteStop } from '../data/route';

export default function RouteScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const openNavigation = (stop: RouteStop) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}&travelmode=driving`;
    Linking.openURL(url);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.header, paddingTop: insets.top + 12 },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={[styles.back, { color: colors.headerSubtext }]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.headerText }]}>
          Today's route
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <View style={styles.chips}>
          <View style={[styles.chip, { backgroundColor: colors.chipBg }]}>
            <Text style={[styles.chipLabel, { color: colors.textSecondary }]}>
              Stops
            </Text>
            <Text style={[styles.chipValue, { color: colors.text }]}>
              {mockRoute.stops.length}
            </Text>
          </View>
          <View style={[styles.chip, { backgroundColor: colors.chipBg }]}>
            <Text style={[styles.chipLabel, { color: colors.textSecondary }]}>
              Distance (approx.)
            </Text>
            <Text style={[styles.chipValue, { color: colors.text }]}>
              {mockRoute.totalDistanceKm} km
            </Text>
          </View>
        </View>

        {mockRoute.stops.map((stop) => (
          <View
            key={stop.order}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.stopHeader}>
              <View style={[styles.number, { backgroundColor: colors.primary }]}>
                <Text style={[styles.numberText, { color: colors.onPrimary }]}>
                  {stop.order}
                </Text>
              </View>
              <Text style={[styles.stopName, { color: colors.text }]}>
                {stop.block}
              </Text>
            </View>

            {stop.bins.map((bin) => {
              const level = getLevel(bin.fill);
              const status = colors.status[level];
              return (
                <View key={bin.id} style={styles.binRow}>
                  <Text style={[styles.binName, { color: colors.textSecondary }]}>
                    {bin.name}
                  </Text>
                  <View style={styles.binRight}>
                    <View style={[styles.badge, { backgroundColor: status.labelBg }]}>
                      <Text style={[styles.badgeText, { color: status.labelText }]}>
                        {LEVEL_LABEL[level]}
                      </Text>
                    </View>
                    <Text style={[styles.percent, { color: status.main }]}>
                      {bin.fill}%
                    </Text>
                  </View>
                </View>
              );
            })}

            <Pressable
              onPress={() => openNavigation(stop)}
              style={[styles.navButton, { borderColor: colors.primary }]}
            >
              <Text style={[styles.navText, { color: colors.primary }]}>
                Navigate
              </Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14 },
  back: { fontSize: 14, marginBottom: 6 },
  headerTitle: { fontSize: 24, fontWeight: '600' },
  list: { padding: 16 },
  chips: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  chip: { flex: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  chipLabel: { fontSize: 12 },
  chipValue: { fontSize: 22, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  stopHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  numberText: { fontSize: 14, fontWeight: '700' },
  stopName: { fontSize: 18, fontWeight: '600' },
  binRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  binName: { fontSize: 14 },
  binRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 11 },
  percent: { fontSize: 16, fontWeight: '700' },
  navButton: {
    marginTop: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  navText: { fontSize: 14, fontWeight: '600' },
});