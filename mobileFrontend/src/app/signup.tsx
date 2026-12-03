import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export default function Signup() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [driverId, setDriverId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSignup = () => {
    setError('');

    if (!fullName.trim() || !email.trim() || !driverId.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Sends newly registered driver to the Login screen
    router.replace('/login');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.header, paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerSub, { color: colors.headerSubtext }]}>Driver Portal</Text>
            <Text style={[styles.headerTitle, { color: colors.headerText }]}>Create Account</Text>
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
          <Text style={[styles.label, { color: colors.textSecondary }]}>Full Name</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Alex Tan"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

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
          <Text style={[styles.label, { color: colors.textSecondary }]}>Driver / Vehicle ID</Text>
          <TextInput
            value={driverId}
            onChangeText={setDriverId}
            placeholder="e.g. DRV-104"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <View>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <View>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Confirm Password</Text>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter password"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
          />
        </View>

        <Pressable
          onPress={handleSignup}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Sign Up</Text>
        </Pressable>

        <Pressable onPress={() => router.replace('/login')} style={styles.linkRow}>
          <Text style={{ color: colors.textSecondary }}>
            Already have an account? <Text style={{ color: colors.primary, fontWeight: '600' }}>Log in</Text>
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