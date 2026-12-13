import type { EquationToken, EvalResult, Expr, Op, Slot, SlotValues } from './types';

function digit(value: number | undefined): EvalResult {
  if (value == null) return { ok: false, error: 'MISSING_SLOT' };
  if (!Number.isInteger(value) || value < 0 || value > 9) return { ok: false, error: 'INVALID_DIGIT' };
  return { ok: true, value: value || 0 };
}

export function evaluateExpr(expr: Expr, slots: readonly Slot[], values: SlotValues): EvalResult {
  for (const slot of slots) {
    const result = digit(values[slot]);
    if (!result.ok) return result;
  }

  function visit(node: Expr): EvalResult {
    if (node.kind === 'slot') return digit(values[node.slot]);
    const left = visit(node.left);
    if (!left.ok) return left;
    const right = visit(node.right);
    if (!right.ok) return right;
    const a = left.value;
    const b = right.value;
    switch (node.op) {
      case '+': return { ok: true, value: a + b };
      case '-': return { ok: true, value: a - b };
      case '*': return { ok: true, value: a * b || 0 };
      case '/':
        if (b === 0) return { ok: false, error: 'DIV_BY_ZERO' };
        if (a % b !== 0) return { ok: false, error: 'NON_INTEGER_DIVISION' };
        return { ok: true, value: a / b || 0 };
    }
  }
  return visit(expr);
}

const symbols: Record<Op, string> = { '+': '+', '-': '−', '*': '·', '/': '÷' };

export function tokenizeExpr(expr: Expr): EquationToken[] {
  const tokens: EquationToken[] = [];
  function visit(node: Expr, parent?: Op, right = false) {
    if (node.kind === 'slot') {
      tokens.push(node);
      return;
    }
    // A left-associative chain can be read in order. Show every other grouping explicitly.
    const grouped = parent !== undefined && (parent !== node.op || right);
    if (grouped) tokens.push({ kind: 'paren', value: '(' });
    visit(node.left, node.op);
    tokens.push({ kind: 'op', op: node.op, symbol: symbols[node.op] });
    visit(node.right, node.op, true);
    if (grouped) tokens.push({ kind: 'paren', value: ')' });
  }
  visit(expr);
  return tokens;
}
