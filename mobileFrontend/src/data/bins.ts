import type { Level } from '../theme';

export type Bin = {
  id: string;
  name: string;
  fill: number; // 0-100, the backend calculates this
};

// Sample data. Replace with the real API once the backend endpoints are ready.
export const mockBins: Bin[] = [
  { id: '1', name: 'Block B - Bin 1', fill: 92 },
  { id: '2', name: 'Block A - Bin 1', fill: 85 },
  { id: '3', name: 'Block C - Bin 2', fill: 65 },
  { id: '4', name: 'Block A - Bin 2', fill: 40 },
  { id: '5', name: 'Block C - Bin 1', fill: 22 },
  { id: '6', name: 'Block B - Bin 2', fill: 15 },
];

export function getLevel(fill: number): Level {
  if (fill >= 80) return 'full';
  if (fill >= 50) return 'half';
  return 'low';
}

export const LEVEL_LABEL: Record<Level, string> = {
  full: 'Full',
  half: 'Half',
  low: 'Low',
};