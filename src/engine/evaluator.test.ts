import { describe, expect, it } from 'vitest';
import { evaluateExpr, tokenizeExpr } from './evaluator';
import { TEMPLATE_MAP } from './templates';
import type { Expr, Op, Slot, SlotValues } from './types';

const s = (slot: Slot): Expr => ({ kind: 'slot', slot });
const op = (op: Op, left: Expr, right: Expr): Expr => ({ kind: 'binary', op, left, right });
const div = op('/', s('a'), s('b'));
const calc = (expr: Expr, values: SlotValues) => evaluateExpr(expr, [], values);

describe('digit validation', () => {
  it.each([undefined, null])('reports missing digit %s before evaluation', value => {
    expect(evaluateExpr(div, ['a', 'b', 'c'], { a: 1, b: 0, c: value } as SlotValues))
      .toEqual({ ok: false, error: 'MISSING_SLOT' });
  });
  it.each([-1, 10, 1.5, NaN, Infinity])('rejects %s', a => {
    expect(calc(div, { a, b: 1 })).toEqual({ ok: false, error: 'INVALID_DIGIT' });
  });
});

it('enforces exact division at each intermediate node', () => {
  const expr = op('*', div, s('c'));
  expect(calc(expr, { a: 3, b: 2, c: 2 })).toEqual({ ok: false, error: 'NON_INTEGER_DIVISION' });
  expect(calc(expr, { a: 0, b: 0, c: 0 })).toEqual({ ok: false, error: 'DIV_BY_ZERO' });
});

it('handles negative intermediate values and returns positive zero', () => {
  const expr = op('/', s('a'), op('-', s('b'), s('c')));
  expect(calc(expr, { a: 8, b: 2, c: 4 })).toEqual({ ok: true, value: -4 });
  expect(calc(expr, { a: 0, b: 2, c: 4 })).toEqual({ ok: true, value: 0 });
});

it.each([
  ['K06.v1', '(a·b·c)−d'], ['O06.v1', '(a·b)÷(c+d)'], ['Z01.v1', 'a·(b−(c÷d))'],
  ['U02.v1', 'a·(b·((c·d)−e))'],
])('displays AST grouping for %s', (id, expected) => {
  const text = tokenizeExpr(TEMPLATE_MAP.get(id)!.expr).map(token =>
    token.kind === 'slot' ? token.slot : token.kind === 'op' ? token.symbol : token.value).join('');
  expect(text).toBe(expected);
});
