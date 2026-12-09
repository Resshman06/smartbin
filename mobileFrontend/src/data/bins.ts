import { FILL_ALERT_THRESHOLD } from '../config';
import type { Level } from '../theme';

export function getLevel(fill: number): Level {
  if (fill >= FILL_ALERT_THRESHOLD) return 'full';
  if (fill >= 50) return 'half';
  return 'low';
}

export const LEVEL_LABEL: Record<Level, string> = {
  full: 'Full',
  half: 'Half',
  low: 'Low',
};