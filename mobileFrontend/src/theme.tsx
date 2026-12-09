import { createContext, useContext, useState, type ReactNode } from 'react';

export type ThemeMode = 'dark' | 'light';
export type Level = 'full' | 'half' | 'low';

type StatusColor = {
  main: string;
  labelText: string;
  labelBg: string;
};

export type Colors = {
  background: string;
  header: string;
  headerText: string;
  headerSubtext: string;
  card: string;
  border: string;
  track: string;
  text: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  chipBg: string;
  status: Record<Level, StatusColor>;
};

// Default theme: night navy
const dark: Colors = {
  background: '#0B1626',
  header: '#0E2238',
  headerText: '#E6F1FF',
  headerSubtext: '#8FA9C7',
  card: '#172A45',
  border: '#24406B',
  track: '#24406B',
  text: '#E6F1FF',
  textSecondary: '#8FA9C7',
  primary: '#22D3EE',
  onPrimary: '#04222B',
  chipBg: '#172A45',
  status: {
    full: { main: '#FF6B6B', labelText: '#FF8A8A', labelBg: '#3A1F2B' },
    half: { main: '#FFA94D', labelText: '#FFB866', labelBg: '#3A2E1A' },
    low: { main: '#51CF66', labelText: '#6EDB88', labelBg: '#173A2A' },
  },
};

// Light theme: fresh lime green
const light: Colors = {
  background: '#F8FBF1',
  header: '#33691E',
  headerText: '#FFFFFF',
  headerSubtext: '#E6F2D5',
  card: '#FFFFFF',
  border: '#CFE3B3',
  track: '#E6F2D5',
  text: '#1F3A12',
  textSecondary: '#4F6B3A',
  primary: '#33691E',
  onPrimary: '#FFFFFF',
  chipBg: '#E6F2D5',
  status: {
    full: { main: '#E53935', labelText: '#B71C1C', labelBg: '#FDECEA' },
    half: { main: '#FB8C00', labelText: '#E65100', labelBg: '#FFF3E0' },
    low: { main: '#7CB342', labelText: '#33691E', labelBg: '#E6F2D5' },
  },
};

type ThemeContextValue = {
  mode: ThemeMode;
  colors: Colors;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark',
  colors: dark,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');

  const value: ThemeContextValue = {
    mode,
    colors: mode === 'dark' ? dark : light,
    toggleTheme: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}