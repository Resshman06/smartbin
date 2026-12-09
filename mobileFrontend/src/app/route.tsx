import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
  Alert,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { DEPOT_LAT, DEPOT_LNG } from '../config';
import { getLevel, LEVEL_LABEL } from '../data/bins';
import { useFleet } from '../data/FleetContext';
import { getNavOptions, type NavOption } from '../data/navigation';
import type { RouteStop } from '../data/route';
import DataBanner from '../components/DataBanner';
import NavAppSheet from '../components/NavAppSheet';
import SkipSheet from '../components/SkipSheet';
import OrderSheet from '../components/OrderSheet';

const DEFAULT_REGION = {
  latitude: DEPOT_LAT,
  longitude: DEPOT_LNG,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

export default function RouteScreen() {
  const { colors } = useTheme();
  const {
    route,
    source,
    error,
    collected,
    deferred,
    removed,
    pendingSkips,
    reload,
    confirmPickup,
    deferStop,
    removeStop,
    moveStop,
  } = useFleet();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [navChoice, setNavChoice] = useState<{
    stop: RouteStop;
    options: NavOption[];
  } | null>(null);
  const [showOrder, setShowOrder] = useState(false);

  const isWaiting = (s: RouteStop) => s.bins.some((b) => !collected[b.id]);
  const waitingStops = route.stops.filter(isWaiting);
  const nextStop = waitingStops[0];
  const anyDone = Object.keys(collected).length > 0;
  const skippedStop = route.stops.find((s) => s.block === pendingSkips[0]);

  const coordKey = route.stops.map((s) => `${s.lat},${s.lng}`).join('|');

  useEffect(() => {
    if (!mapReady || route.stops.length === 0) return;
    mapRef.current?.fitToCoordinates(
      route.stops.map((s) => ({ latitude: s.lat, longitude: s.lng })),
      {
        edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
        animated: true,
      }
    );
  }, [coordKey, mapReady]);

  const stopColor = (stop: RouteStop) => {
    const worst = Math.max(...stop.bins.map((b) => b.fill));
    return colors.status[getLevel(worst)].main;
  };

  const focusStop = (stop: RouteStop) => {
    setSelected(stop.block);
    mapRef.current?.animateToRegion(
      {
        latitude: stop.lat,
        longitude: stop.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      400
    );
  };

  const openOption = (option: NavOption) => {
    setNavChoice(null);
    Linking.openURL(option.url).catch(() =>
      Alert.alert('Could not open', `Unable to open ${option.label} on this device.`)
    );
  };

  const onStartRoute = async () => {
    if (!nextStop) return;
    const options = await getNavOptions(nextStop.lat, nextStop.lng);
    if (options.length === 1) {
      openOption(options[0]);
      return;
    }
    setNavChoice({ stop: nextStop, options });
  };

  const onConfirm = async (binId: string) => {
    setBusyId(binId);
    const err = await confirmPickup(binId);
    setBusyId(null);
    if (err) {
      Alert.alert('Could not confirm pickup', err);
    }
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
          Route map
        </Text>
        <Text style={[styles.headerSub, { color: colors.headerSubtext }]}>
          {route.stops.length} stops · {route.totalDistanceKm} km (approx.)
        </Text>
      </View>

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={DEFAULT_REGION}
        onMapReady={() => setMapReady(true)}
      >
        {route.stops.map((stop) => (
          <Marker
            key={stop.block}
            coordinate={{ latitude: stop.lat, longitude: stop.lng }}
            onPress={() => focusStop(stop)}
          >
            <View
              style={[
                styles.pin,
                {
                  backgroundColor: stopColor(stop),
                  borderColor: selected === stop.block ? colors.text : '#FFFFFF',
                },
              ]}
            >
              <Text style={styles.pinText}>{stop.order}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <View style={{ height: Math.round(height * 0.46) }}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
          <DataBanner source={source} error={error} onRetry={reload} />

          {waitingStops.length > 1 && (
            <Pressable
              onPress={() => setShowOrder(true)}
              hitSlop={8}
              style={styles.editOrder}
            >
              <Text style={[styles.editOrderText, { color: colors.primary }]}>
                Edit order
              </Text>
            </Pressable>
          )}

          {route.stops.length === 0 && source !== 'loading' && (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.stopName, { color: colors.text }]}>
                No pickups needed
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No bins are waiting for collection right now.
              </Text>
            </View>
          )}

          {route.stops.map((stop) => {
            const allDone = stop.bins.every((b) => collected[b.id]);
            return (
              <Pressable
                key={stop.block}
                onPress={() => focusStop(stop)}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: selected === stop.block ? colors.primary : colors.border,
                    opacity: allDone ? 0.7 : 1,
                  },
                ]}
              >
                <View style={styles.stopHeader}>
                  <View style={[styles.number, { backgroundColor: stopColor(stop) }]}>
                    <Text style={styles.numberText}>{stop.order}</Text>
                  </View>
                  <Text style={[styles.stopName, { color: colors.text }]}>
                    {stop.block}
                  </Text>
                  {deferred[stop.block] && !allDone && (
                    <Text style={[styles.tag, { color: colors.textSecondary }]}>
                      Deferred
                    </Text>
                  )}
                  {allDone && (
                    <Text style={[styles.doneChip, { color: colors.status.low.main }]}>
                      Completed
                    </Text>
                  )}
                </View>

                {stop.bins.map((bin) => {
                  const level = getLevel(bin.fill);
                  const status = colors.status[level];
                  const done = collected[bin.id];
                  const busy = busyId === bin.id;

                  return (
                    <View key={bin.id} style={styles.binBlock}>
                      <View style={styles.binTop}>
                        <Text style={[styles.binName, { color: colors.text }]}>
                          {bin.name}
                        </Text>
                        <View style={styles.binRight}>
                          <View
                            style={[styles.badge, { backgroundColor: status.labelBg }]}
                          >
                            <Text style={[styles.badgeText, { color: status.labelText }]}>
                              {LEVEL_LABEL[level]}
                            </Text>
                          </View>
                          <Text style={[styles.percent, { color: status.main }]}>
                            {bin.fill}%
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.track, { backgroundColor: colors.track }]}>
                        <View
                          style={[
                            styles.bar,
                            { width: `${bin.fill}%`, backgroundColor: status.main },
                          ]}
                        />
                      </View>

                      {done ? (
                        <Text
                          style={[styles.doneText, { color: colors.status.low.main }]}
                        >
                          Picked up · level now {bin.fill}%
                        </Text>
                      ) : (
                        <Pressable
                          disabled={busy}
                          onPress={() => onConfirm(bin.id)}
                          style={[
                            styles.confirmButton,
                            { backgroundColor: colors.primary, opacity: busy ? 0.6 : 1 },
                          ]}
                        >
                          <Text style={[styles.confirmText, { color: colors.onPrimary }]}>
                            {busy ? 'Confirming...' : 'Confirm pickup'}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </Pressable>
            );
          })}

          {removed.length > 0 && (
            <View style={styles.removedWrap}>
              <Text style={[styles.removedTitle, { color: colors.textSecondary }]}>
                Removed from route
              </Text>
              {removed.map((r, i) => (
                <View
                  key={`${r.block}-${i}`}
                  style={[
                    styles.card,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.stopName, { color: colors.text }]}>{r.block}</Text>
                  <Text style={[styles.removedBins, { color: colors.textSecondary }]}>
                    {r.bins.join(', ')}
                  </Text>
                  <Text style={[styles.removedReason, { color: colors.text }]}>
                    Reason: {r.reason}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + 8,
            },
          ]}
        >
          <Pressable
            disabled={!nextStop}
            onPress={onStartRoute}
            style={[
              styles.startButton,
              { backgroundColor: colors.primary, opacity: nextStop ? 1 : 0.5 },
            ]}
          >
            <Text style={[styles.startText, { color: colors.onPrimary }]}>
              {nextStop
                ? anyDone
                  ? 'Navigate to next stop'
                  : 'Start route'
                : 'No stops to navigate'}
            </Text>
            {nextStop && (
              <Text style={[styles.startSub, { color: colors.onPrimary }]}>
                Next: {nextStop.block}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      {navChoice && (
        <NavAppSheet
          stopName={navChoice.stop.block}
          options={navChoice.options}
          onPick={openOption}
          onClose={() => setNavChoice(null)}
        />
      )}

      {skippedStop && (
        <SkipSheet
          key={skippedStop.block}
          block={skippedStop.block}
          binNames={skippedStop.bins.filter((b) => !collected[b.id]).map((b) => b.name)}
          onDefer={() => deferStop(skippedStop.block)}
          onRemove={(reason) => removeStop(skippedStop.block, reason)}
        />
      )}

      {showOrder && (
        <OrderSheet
          stops={waitingStops}
          onMove={moveStop}
          onClose={() => setShowOrder(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  back: { fontSize: 14, marginBottom: 4 },
  headerTitle: { fontSize: 22, fontWeight: '600' },
  headerSub: { fontSize: 12, marginTop: 2 },
  map: { flex: 1 },
  pin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  scroll: { flex: 1 },
  list: { padding: 12 },
  editOrder: { alignSelf: 'flex-end', marginBottom: 8 },
  editOrderText: { fontSize: 14, fontWeight: '600' },
  card: { borderWidth: 1.5, borderRadius: 14, padding: 12, marginBottom: 10 },
  emptyText: { fontSize: 14, marginTop: 4 },
  stopHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  number: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  numberText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  stopName: { fontSize: 17, fontWeight: '600', flex: 1 },
  tag: { fontSize: 12, fontWeight: '600' },
  doneChip: { fontSize: 12, fontWeight: '600' },
  binBlock: { paddingVertical: 6 },
  binTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  binName: { fontSize: 14 },
  binRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 11 },
  percent: { fontSize: 16, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, marginTop: 8, marginBottom: 8 },
  bar: { height: 6, borderRadius: 3 },
  confirmButton: { borderRadius: 8, paddingVertical: 9, alignItems: 'center' },
  confirmText: { fontSize: 13, fontWeight: '600' },
  doneText: { fontSize: 13, fontWeight: '600' },
  removedWrap: { marginTop: 6 },
  removedTitle: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  removedBins: { fontSize: 13, marginTop: 2 },
  removedReason: { fontSize: 14, marginTop: 6 },
  footer: { paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1 },
  startButton: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  startText: { fontSize: 16, fontWeight: '600' },
  startSub: { fontSize: 12, marginTop: 2, opacity: 0.85 },
});