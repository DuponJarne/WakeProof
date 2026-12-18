import { MathDifficulty } from '../types/alarm';

export interface MathProblem {
  expression: string;
  answer: number;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export const MATH_DIFFICULTY_LABELS: Record<
  MathDifficulty,
  { label: string; example: string; color: string }
> = {
  easy: { label: 'Easy', example: '7 + 5', color: '#22C55E' },
  normal: { label: 'Normal', example: '24 + 19 - 8', color: '#3B82F6' },
  hard: { label: 'Hard', example: '(14 × 6) + 37', color: '#F59E0B' },
  very_hard: { label: 'Very Hard', example: '(23 × 14) - 89', color: '#F97316' },
  hell: { label: 'Hell Mode 🔥', example: '(19 × 17) + (14 × 13) - 64', color: '#EF4444' },
};

export function generateMathProblem(difficulty: MathDifficulty): MathProblem {
  switch (difficulty) {
    case 'easy': {
      const a = randInt(2, 15);
      const b = randInt(2, 15);
      if (Math.random() < 0.65) {
        return { expression: `${a} + ${b}`, answer: a + b };
      }
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      return { expression: `${big} − ${small}`, answer: big - small };
    }

    case 'normal': {
      const a = randInt(12, 55);
      const b = randInt(10, 45);
      const c = randInt(4, 25);
      const roll = Math.random();
      if (roll < 0.45) {
        return { expression: `${a} + ${b} + ${c}`, answer: a + b + c };
      }
      if (roll < 0.8) {
        const answer = a + b - c;
        return { expression: `${a} + ${b} − ${c}`, answer };
      }
      const m1 = randInt(3, 12);
      const m2 = randInt(3, 9);
      return { expression: `${m1} × ${m2} + ${c}`, answer: m1 * m2 + c };
    }

    case 'hard': {
      const a = randInt(11, 29);
      const b = randInt(4, 12);
      const c = randInt(15, 75);
      if (Math.random() < 0.5) {
        return { expression: `(${a} × ${b}) + ${c}`, answer: a * b + c };
      }
      const prod = a * b;
      const sub = Math.min(c, prod - 1);
      return { expression: `(${a} × ${b}) − ${sub}`, answer: prod - sub };
    }

    case 'very_hard': {
      const a = randInt(13, 39);
      const b = randInt(11, 24);
      const c = randInt(25, 140);
      const roll = Math.random();
      if (roll < 0.5) {
        return { expression: `(${a} × ${b}) + ${c}`, answer: a * b + c };
      }
      const prod = a * b;
      const sub = Math.min(c, prod - 10);
      return { expression: `(${a} × ${b}) − ${sub}`, answer: prod - sub };
    }

    case 'hell': {
      const variant = randInt(0, 2);
      if (variant === 0) {
        const a = randInt(13, 29);
        const b = randInt(12, 23);
        const c = randInt(11, 21);
        const d = randInt(11, 19);
        const e = randInt(20, 95);
        return {
          expression: `(${a} × ${b}) + (${c} × ${d}) − ${e}`,
          answer: a * b + c * d - e,
        };
      }
      if (variant === 1) {
        const sq = randInt(12, 25);
        const a = randInt(14, 29);
        const b = randInt(11, 19);
        const c = randInt(30, 120);
        return {
          expression: `${sq}² + (${a} × ${b}) − ${c}`,
          answer: sq * sq + a * b - c,
        };
      }
      const a = randInt(17, 37);
      const b = randInt(13, 27);
      const c = randInt(7, 19);
      const d = randInt(40, 180);
      return {
        expression: `(${a} × ${b}) + (${c} × ${c}) + ${d}`,
        answer: a * b + c * c + d,
      };
    }
  }
}

export function generateMathSet(difficulty: MathDifficulty, count: number): MathProblem[] {
  const safeCount = Math.max(1, Math.min(99, Math.round(count)));
  return Array.from({ length: safeCount }, () => generateMathProblem(difficulty));
}
