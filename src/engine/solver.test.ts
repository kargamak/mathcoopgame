import { expect, it } from 'vitest';
import { getSmartHint } from './solver';
import { TEMPLATE_MAP } from './templates';

const sum = TEMPLATE_MAP.get('K01.v1')!;
const hint = (values: Parameters<typeof getSmartHint>[2]) => getSmartHint(sum, 10, values, '811');

it('recognizes alternate solutions, including a filled zero', () => {
  expect(hint({ a: 0, b: 5, c: 5 })).toEqual({ kind: 'solved' });
});

it('fills an empty slot without changing compatible noncanonical digits', () => {
  expect(hint({ a: 0, b: 7 })).toEqual({ kind: 'fill', slot: 'c', digit: 3 });
  expect(hint({})).toEqual({ kind: 'fill', slot: 'a', digit: 8 });
});

it('suggests a minimum-edit repair that can lead to a solution', () => {
  const values = { a: 9, b: 8 };
  const repair = hint(values);
  expect(repair.kind).toBe('conflict');
  if (repair.kind !== 'conflict') throw new Error('Expected conflict');
  expect(repair.conflictSlots).toEqual([repair.fixSlot]);
  expect(hint({ ...values, [repair.fixSlot]: repair.fixDigit }).kind).toBe('fill');
});

it('identifies multiple conflicts and treats out-of-range inputs as filled', () => {
  const result = hint({ a: 15, b: 9, c: 9 });
  expect(result.kind === 'conflict' && result.conflictSlots.length).toBe(2);
});

it('rules out completions with invalid intermediate division', () => {
  const template = TEMPLATE_MAP.get('Z01.v1')!;
  const result = getSmartHint(template, 3, { a: 2, b: 3, c: 3, d: 2 }, '1411');
  expect(result.kind).toBe('conflict');
});
