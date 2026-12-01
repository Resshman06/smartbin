import { Stack } from 'expo-router';
import { StatusBar } from 'react-native';
import { ThemeProvider } from '../theme';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <StatusBar barStyle="light-content" />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}