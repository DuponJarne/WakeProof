import { MemoryDifficulty } from '../types/alarm';

export interface MemorySpec {
  label: string;
  gridSize: number; // e.g., 3 => 3x3
  tilesToMemorize: number;
  previewMs: number;
  color: string;
}

export const MEMORY_DIFFICULTY_SPECS: Record<MemoryDifficulty, MemorySpec> = {
  easy: {
    label: 'Easy (3×3)',
    gridSize: 3,
    tilesToMemorize: 4,
    previewMs: 2200,
    color: '#22C55E',
  },
  normal: {
    label: 'Normal (4×4)',
    gridSize: 4,
    tilesToMemorize: 6,
    previewMs: 2000,
    color: '#3B82F6',
  },
  hard: {
    label: 'Hard (4×4+)',
    gridSize: 4,
    tilesToMemorize: 8,
    previewMs: 1700,
    color: '#F59E0B',
  },
  expert: {
    label: 'Expert (5×5)',
    gridSize: 5,
    tilesToMemorize: 10,
    previewMs: 1600,
    color: '#EF4444',
  },
};

export function generateMemoryTiles(gridSize: number, count: number): number[] {
  const total = gridSize * gridSize;
  const safeCount = Math.max(1, Math.min(total - 1, count));
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, safeCount).sort((a, b) => a - b);
}
