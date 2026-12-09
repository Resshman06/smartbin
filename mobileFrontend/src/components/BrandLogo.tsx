import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../theme';

type Props = {
  tag?: string; // small label next to the name, e.g. DRIVER
};

export default function BrandLogo({ tag }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.iconBox}>
        <FontAwesome5 name="recycle" size={15} color={colors.headerText} />
      </View>
      <Text style={[styles.name, { color: colors.headerText }]}>SmartBin</Text>
      {tag ? (
        <View style={[styles.tag, { borderColor: colors.headerSubtext }]}>
          <Text style={[styles.tagText, { color: colors.headerSubtext }]}>{tag}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  name: { fontSize: 16, fontWeight: '700' },
  tag: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tagText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
});