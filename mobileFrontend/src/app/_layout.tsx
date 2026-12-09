import { Stack } from 'expo-router';
import { StatusBar } from 'react-native';
import { ThemeProvider } from '../theme';
import { FleetProvider } from '../data/FleetContext';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <FleetProvider>
        <StatusBar barStyle="light-content" />
        <Stack screenOptions={{ headerShown: false }} />
      </FleetProvider>
    </ThemeProvider>
  );
}