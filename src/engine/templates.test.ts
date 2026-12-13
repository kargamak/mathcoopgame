import { expect, it } from 'vitest';
import { evaluateExpr } from './evaluator';
import { PUZZLE_CATALOG, getRemainingCount } from './puzzleSelector';
import { DIFFICULTY_META, TEMPLATES } from './templates';
import type { Difficulty, Expr } from './types';

function postfix(expr: Expr): string {
  return expr.kind === 'slot' ? expr.slot : postfix(expr.left) + postfix(expr.right) + expr.op;
}

it('preserves versioned ASTs, slot order, and level unlocks', () => {
  const groups = [
    ['kolay', '112234', 'ab+c+ ab*c+ abc+* ab+c- ab+cd+* ab*c*d-'],
    ['orta', '112345', 'ab*c/d+ ab+c/d+ ab*c+d/ ab-cd+* abc+*d/ ab*cd+/'],
    ['zor', '123345', 'abcd/-* ab*cd*-e/ ab+cd*e/* ab*cd-/e+ abcd+**e- ab*c+de-/'],
    ['usta', '123345', 'ab*c*d*e- abcd*e-** ab*c-de** ab*c*de+/ ab*c/de-/ abc*d-*e/'],
  ];
  expect(TEMPLATES).toHaveLength(24);
  for (const [difficulty, levels, expressions] of groups) {
    const templates = TEMPLATES.filter(t => t.difficulty === difficulty);
    expect(templates.map(t => postfix(t.expr))).toEqual(expressions.split(' '));
    expect(templates.map(t => t.minLevel).join('')).toBe(levels);
    templates.forEach((t, i) => {
      expect(t.id).toBe(difficulty[0].toUpperCase() + '0' + (i + 1) + '.v1');
      expect(t.slots.join('')).toBe(postfix(t.expr).replace(/[^a-e]/g, ''));
    });
  }
});

it('has unique playable entries for every difficulty and level', () => {
  expect(PUZZLE_CATALOG.length).toBeGreaterThanOrEqual(2000);
  expect(new Set(PUZZLE_CATALOG.map(p => p.key)).size).toBe(PUZZLE_CATALOG.length);
  for (const difficulty of Object.keys(DIFFICULTY_META) as Difficulty[]) {
    expect(getRemainingCount(difficulty, [])).toBeGreaterThanOrEqual(100);
    for (let level = 1; level <= 5; level++) {
      expect(getRemainingCount(difficulty, [], level)).toBeGreaterThanOrEqual(5);
    }
  }
});

it('validates every canonical solution with the runtime evaluator', () => {
  for (const { template, canonicalDigits, target } of PUZZLE_CATALOG) {
    expect(canonicalDigits).toMatch(new RegExp('^[0-9]{' + template.slots.length + '}$'));
    const values = Object.fromEntries(template.slots.map((s, i) => [s, Number(canonicalDigits[i])]));
    expect(target).toBeGreaterThan(1);
    expect(evaluateExpr(template.expr, template.slots, values)).toEqual({ ok: true, value: target });
  }
  expect(PUZZLE_CATALOG.find(p => p.templateId === 'K06.v1' && p.target === 256)?.canonicalDigits).toBe('8840');
});
