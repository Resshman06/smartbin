import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { SHOW_DATA_BANNER } from '../config';
import type { DataSource } from '../data/useApiData';

type Props = {
  source: DataSource;
  error: string | null;
  onRetry: () => void;
};

export default function DataBanner({ source, error, onRetry }: Props) {
  const { colors } = useTheme();

  // Hidden unless EXPO_PUBLIC_SHOW_DATA_BANNER=true
  if (!SHOW_DATA_BANNER) return null;
  if (source === 'api') return null;

  const loading = source === 'loading';

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: colors.chipBg, borderColor: colors.border },
      ]}
    >
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.text }]}>
          {loading ? 'Loading from server...' : 'Showing demo data'}
        </Text>
        {!loading && error ? (
          <Text style={[styles.sub, { color: colors.textSecondary }]}>{error}</Text>
        ) : null}
      </View>
      {!loading && (
        <Pressable onPress={onRetry} hitSlop={10}>
          <Text style={[styles.retry, { color: colors.primary }]}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  textWrap: { flex: 1, paddingRight: 12 },
  title: { fontSize: 14, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  retry: { fontSize: 14, fontWeight: '600' },
});