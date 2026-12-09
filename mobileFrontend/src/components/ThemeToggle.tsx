import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

export default function ThemeToggle() {
  const { mode, colors, toggleTheme } = useTheme();

  return (
    <Pressable
      onPress={toggleTheme}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={
        mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      }
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.headerSubtext, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons
        name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
        size={18}
        color={colors.headerText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});