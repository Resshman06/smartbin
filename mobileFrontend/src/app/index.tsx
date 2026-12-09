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
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useFleet } from '../data/FleetContext';
import { FILL_ALERT_THRESHOLD, SCHEDULED_PICKUP_TIME } from '../config';
import DataBanner from '../components/DataBanner';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';

type User = { name: string; email: string };

// Login has no real accounts yet, so the name comes from the email:
// alex.tan@smartbin.com -> Alex Tan
function nameFromEmail(email: string) {
  const local = email.split('@')[0] ?? '';
  const words = local
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'Driver';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

// ---------------------------------------------------------------
// Login page (from the teammate)
// ---------------------------------------------------------------
function LoginScreen({ onLogin }: { onLogin: (email: string) => void }) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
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

    onLogin(email.trim());
  };

  return (
    <KeyboardAvoidingView
      style={[loginStyles.screen, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View
        style={[
          loginStyles.header,
          { backgroundColor: colors.header, paddingTop: insets.top + 14 },
        ]}
      >
        <View style={loginStyles.headerRow}>
          <View>
            <BrandLogo tag="DRIVER" />
            <Text style={[loginStyles.headerTitle, { color: colors.headerText }]}>
              Welcome Back
            </Text>
          </View>

          <ThemeToggle />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          loginStyles.scrollContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Main Form Card */}
        <View
          style={[
            loginStyles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[loginStyles.cardHeading, { color: colors.text }]}>
            Sign in to your account
          </Text>
          <Text style={[loginStyles.cardSubtext, { color: colors.textSecondary }]}>
            Enter your driver credentials to access today's collection route.
          </Text>

          {error ? (
            <View
              style={[
                loginStyles.errorBox,
                {
                  backgroundColor: colors.status.full.labelBg,
                  borderColor: colors.status.full.main,
                },
              ]}
            >
              <Text style={[loginStyles.errorText, { color: colors.status.full.labelText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <View style={loginStyles.fieldGroup}>
            <Text style={[loginStyles.label, { color: colors.textSecondary }]}>
              Email Address
            </Text>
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
                loginStyles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: focusedField === 'email' ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={loginStyles.fieldGroup}>
            <Text style={[loginStyles.label, { color: colors.textSecondary }]}>Password</Text>
            <View
              style={[
                loginStyles.passwordWrapper,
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
                placeholder="Enter your password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                style={[loginStyles.passwordInput, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
                style={loginStyles.showToggle}
              >
                <Text style={[loginStyles.showToggleText, { color: colors.primary }]}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleLogin}
            style={({ pressed }) => [
              loginStyles.button,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[loginStyles.buttonText, { color: colors.onPrimary }]}>Log In</Text>
          </Pressable>
        </View>

        {/* Footer Switch */}
        <Pressable
          onPress={() => router.push('/signup')}
          style={({ pressed }) => [loginStyles.linkRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[loginStyles.linkText, { color: colors.textSecondary }]}>
            Don't have an account?{' '}
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Sign up</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------
// Notifications page (shown after login)
// ---------------------------------------------------------------
function NotificationsScreen({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { colors } = useTheme();
  const { route, source, error, reload } = useFleet();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [menuOpen, setMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  const isFull = (fill: number) => fill >= FILL_ALERT_THRESHOLD;
  const fullCount = route.stops.reduce(
    (n, stop) => n + stop.bins.filter((b) => isFull(b.fill)).length,
    0
  );
  const fullStops = route.stops.filter((s) => s.bins.some((b) => isFull(b.fill))).length;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
        style={[
          styles.header,
          { backgroundColor: colors.header, paddingTop: insets.top + 12 },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <BrandLogo />
            <Text style={[styles.headerTitle, { color: colors.headerText }]}>
              Notifications
            </Text>
          </View>

          <View style={styles.headerActions}>
            <ThemeToggle />

            <Pressable
              onPress={() => setMenuOpen((open) => !open)}
              style={[styles.pill, { borderColor: colors.headerSubtext }]}
            >
              <View style={styles.avatar}>
                <Text style={[styles.avatarText, { color: colors.headerText }]}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.pillName, { color: colors.headerText }]}
              >
                {user.name}
              </Text>
              <Ionicons
                name={menuOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.headerText}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <DataBanner source={source} error={error} onRetry={reload} />

        {source !== 'loading' && (
          <>
            {fullCount > 0 ? (
              <Pressable
                onPress={() => router.push('/route')}
                style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View
                  style={[styles.accent, { backgroundColor: colors.status.full.main }]}
                />
                <View style={styles.cardBody}>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    Overflow alert · Now
                  </Text>
                  <Text style={[styles.title, { color: colors.text }]}>
                    Bins need pickup
                  </Text>
                  <Text style={[styles.message, { color: colors.textSecondary }]}>
                    {fullCount} {fullCount === 1 ? 'bin has' : 'bins have'} reached{' '}
                    {FILL_ALERT_THRESHOLD}% or more, across {fullStops}{' '}
                    {fullStops === 1 ? 'stop' : 'stops'}.
                  </Text>
                  <Text style={[styles.action, { color: colors.primary }]}>
                    Start route ›
                  </Text>
                </View>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View
                  style={[styles.accent, { backgroundColor: colors.status.low.main }]}
                />
                <View style={styles.cardBody}>
                  <Text style={[styles.title, { color: colors.text }]}>All clear</Text>
                  <Text style={[styles.message, { color: colors.textSecondary }]}>
                    No bins are at {FILL_ALERT_THRESHOLD}% or more right now.
                  </Text>
                </View>
              </View>
            )}

            <Pressable
              onPress={() => router.push('/route')}
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.accent, { backgroundColor: colors.primary }]} />
              <View style={styles.cardBody}>
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  Scheduled
                </Text>
                <Text style={[styles.title, { color: colors.text }]}>
                  Time to pick up
                </Text>
                <Text style={[styles.message, { color: colors.textSecondary }]}>
                  Scheduled pickup at {SCHEDULED_PICKUP_TIME}. {route.stops.length}{' '}
                  stops assigned.
                </Text>
                <Text style={[styles.action, { color: colors.primary }]}>
                  Start route ›
                </Text>
              </View>
            </Pressable>
          </>
        )}
      </ScrollView>

      {menuOpen && (
        <>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
          />
          <View
            style={[
              styles.menu,
              {
                top: headerHeight + 6,
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.menuUser}>
              <Text style={[styles.menuName, { color: colors.text }]}>{user.name}</Text>
              <Text style={[styles.menuEmail, { color: colors.textSecondary }]}>
                {user.email}
              </Text>
            </View>

            <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onLogout();
              }}
              style={styles.menuItem}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.status.full.main} />
              <Text style={[styles.menuItemText, { color: colors.status.full.main }]}>
                Log out
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

// ---------------------------------------------------------------
// This file is the first screen: login first, then notifications
// ---------------------------------------------------------------
export default function Index() {
  const [user, setUser] = useState<User | null>(null);

  if (!user) {
    return (
      <LoginScreen
        onLogin={(email) => setUser({ name: nameFromEmail(email), email })}
      />
    );
  }
  return <NotificationsScreen user={user} onLogout={() => setUser(null)} />;
}

const loginStyles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 26, fontWeight: '700', marginTop: 8 },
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 24, fontWeight: '600', marginTop: 6 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    borderWidth: 1,
    borderRadius: 18,
    paddingLeft: 4,
    paddingRight: 10,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  avatarText: { fontSize: 13, fontWeight: '700' },
  pillName: { fontSize: 13, fontWeight: '500', maxWidth: 96 },
  list: { padding: 16 },
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
  },
  accent: { width: 6 },
  cardBody: { flex: 1, padding: 14 },
  meta: { fontSize: 12, marginBottom: 4 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  message: { fontSize: 14, lineHeight: 20 },
  action: { fontSize: 14, fontWeight: '600', marginTop: 10 },
  menu: {
    position: 'absolute',
    right: 16,
    minWidth: 210,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  menuUser: { paddingHorizontal: 14, paddingVertical: 10 },
  menuName: { fontSize: 14, fontWeight: '600' },
  menuEmail: { fontSize: 12, marginTop: 2 },
  menuDivider: { height: 1 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemText: { fontSize: 14, fontWeight: '600' },
});