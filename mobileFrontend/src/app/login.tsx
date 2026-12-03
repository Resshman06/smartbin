import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export default function Login() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = () => {
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    // Returns to the main dashboard (src/app/index.tsx)
    router.replace('/');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.header, paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerSub, { color: colors.headerSubtext }]}>Driver Portal</Text>
            <Text style={[styles.headerTitle, { color: colors.headerText }]}>Welcome Back</Text>
          </View>

          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { borderColor: colors.headerSubtext }]}
          >
            <Text style={[styles.backBtnText, { color: colors.headerText }]}>Back</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        {error ? (
          <View style={[styles.errorBox, { borderColor: colors.status.full.main }]}>
            <Text style={{ color: colors.status.full.main }}>{error}</Text>
          </View>
        ) : null}

        <View>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="driver@gmail.com"
            placeholderTextColor={colors.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <View>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <Pressable
          onPress={handleLogin}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Log In</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/signup')} style={styles.linkRow}>
          <Text style={{ color: colors.textSecondary }}>
            Don't have an account? <Text style={{ color: colors.primary, fontWeight: '600' }}>Sign up</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { fontSize: 12 },
  headerTitle: { fontSize: 24, fontWeight: '600' },
  backBtn: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  backBtnText: { fontSize: 12 },
  form: { padding: 16, gap: 14 },
  label: { fontSize: 13, marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  linkRow: { alignItems: 'center', paddingVertical: 8 },
});