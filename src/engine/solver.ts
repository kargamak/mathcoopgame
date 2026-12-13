import { evaluateExpr } from './evaluator';
import type { Slot, SlotValues, Template } from './types';

export type SmartHint =
  | { kind: 'solved' }
  | { kind: 'fill'; slot: Slot; digit: number }
  | { kind: 'conflict'; conflictSlots: Slot[]; fixSlot: Slot; fixDigit: number };

export function getSmartHint(template: Template, target: number, currentValues: SlotValues, canonicalDigits: string): SmartHint {
  const { slots, expr } = template;
  const values: SlotValues = {};
  let best: SlotValues | undefined;
  let bestDistance = Infinity;

  // Search matching digits first. Each mismatch costs one edit to a filled slot.
  const choices = slots.map((slot, i) => {
    const current = currentValues[slot];
    const canonical = Number(canonicalDigits[i]);
    return [...new Set([current, canonical, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9])]
      .filter((n): n is number => n != null && Number.isInteger(n) && n >= 0 && n <= 9);
  });

  function search(index: number, distance: number) {
    if (distance >= bestDistance) return;
    if (index === slots.length) {
      const result = evaluateExpr(expr, slots, values);
      if (result.ok && result.value === target) {
        best = { ...values };
        bestDistance = distance;
      }
      return;
    }
    const slot = slots[index];
    const current = currentValues[slot];
    for (const digit of choices[index]) {
      values[slot] = digit;
      search(index + 1, distance + Number(current != null && current !== digit));
      if (bestDistance === distance) break;
    }
  }

  search(0, 0);
  if (!best) throw new RangeError('Target has no solution for ' + template.id);
  const solution = best;
  const conflictSlots = slots.filter(s => currentValues[s] != null && currentValues[s] !== solution[s]);
  if (conflictSlots.length) {
    const fixSlot = conflictSlots[0];
    return { kind: 'conflict', conflictSlots, fixSlot, fixDigit: solution[fixSlot]! };
  }
  const empty = slots.find(s => currentValues[s] == null);
  return empty ? { kind: 'fill', slot: empty, digit: solution[empty]! } : { kind: 'solved' };
}
