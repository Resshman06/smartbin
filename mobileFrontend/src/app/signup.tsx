import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

type FieldName = 'fullName' | 'email' | 'driverId' | 'password' | 'confirmPassword' | null;

export default function Signup() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [driverId, setDriverId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focusedField, setFocusedField] = useState<FieldName>(null);
  const [error, setError] = useState('');

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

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
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Redirects newly registered driver back to Login (src/app/index.tsx)
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.header, paddingTop: insets.top + 14 },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <View style={[styles.portalBadge, { borderColor: colors.headerSubtext }]}>
              <Text style={[styles.portalBadgeText, { color: colors.headerSubtext }]}>
                SMARTBIN DRIVER
              </Text>
            </View>
            <Text style={[styles.headerTitle, { color: colors.headerText }]}>
              Create Account
            </Text>
          </View>

          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backBtn,
              { borderColor: colors.headerSubtext, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.backBtnText, { color: colors.headerText }]}>Back</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Main Form Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardHeading, { color: colors.text }]}>
            Driver registration
          </Text>
          <Text style={[styles.cardSubtext, { color: colors.textSecondary }]}>
            Register your details and vehicle ID to get started.
          </Text>

          {error ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: colors.status.full.labelBg,
                  borderColor: colors.status.full.main,
                },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.status.full.labelText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Full Name</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              onFocus={() => setFocusedField('fullName')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g. Alex Tan"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: focusedField === 'fullName' ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              placeholder="driver@smartbin.com"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: focusedField === 'email' ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Driver / Vehicle ID
            </Text>
            <TextInput
              value={driverId}
              onChangeText={setDriverId}
              onFocus={() => setFocusedField('driverId')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g. DRV-104"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="characters"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: focusedField === 'driverId' ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
            <View
              style={[
                styles.passwordWrapper,
                {
                  backgroundColor: colors.background,
                  borderColor: focusedField === 'password' ? colors.primary : colors.border,
                },
              ]}
            >
              <TextInput
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder="Minimum 6 characters"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
                style={styles.showToggle}
              >
                <Text style={[styles.showToggleText, { color: colors.primary }]}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Confirm Password
            </Text>
            <View
              style={[
                styles.passwordWrapper,
                {
                  backgroundColor: colors.background,
                  borderColor:
                    focusedField === 'confirmPassword' ? colors.primary : colors.border,
                },
              ]}
            >
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setFocusedField('confirmPassword')}
                onBlur={() => setFocusedField(null)}
                placeholder="Re-enter password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showConfirm}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowConfirm((prev) => !prev)}
                hitSlop={8}
                style={styles.showToggle}
              >
                <Text style={[styles.showToggleText, { color: colors.primary }]}>
                  {showConfirm ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleSignup}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Sign Up</Text>
          </Pressable>
        </View>

        {/* Footer Switch */}
        <Pressable
          onPress={() => router.replace('/')}
          style={({ pressed }) => [styles.linkRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.linkText, { color: colors.textSecondary }]}>
            Already have an account?{' '}
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Log in</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  portalBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 6,
  },
  portalBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  headerTitle: { fontSize: 26, fontWeight: '700' },
  backBtn: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  backBtnText: { fontSize: 13, fontWeight: '500' },
  scrollContent: { padding: 16, paddingTop: 20 },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  cardHeading: { fontSize: 18, fontWeight: '700' },
  cardSubtext: { fontSize: 13, lineHeight: 18, marginTop: -8, marginBottom: 4 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
  },
  showToggle: { paddingLeft: 10, paddingVertical: 6 },
  showToggleText: { fontSize: 13, fontWeight: '600' },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: { fontSize: 13, fontWeight: '500' },
  button: {
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  linkRow: { alignItems: 'center', paddingVertical: 18 },
  linkText: { fontSize: 14 },
});