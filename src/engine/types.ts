export type Slot = 'a' | 'b' | 'c' | 'd' | 'e';
export type Op = '+' | '-' | '*' | '/';
export type Expr =
  | { kind: 'slot'; slot: Slot }
  | { kind: 'binary'; op: Op; left: Expr; right: Expr };
export type Difficulty = 'kolay' | 'orta' | 'zor' | 'usta';
export type GameMode = 'level' | 'endless';
export type EvalError = 'MISSING_SLOT' | 'INVALID_DIGIT' | 'DIV_BY_ZERO' | 'NON_INTEGER_DIVISION';
export type EvalResult = { ok: true; value: number } | { ok: false; error: EvalError };
export type EquationToken =
  | { kind: 'slot'; slot: Slot }
  | { kind: 'op'; op: Op; symbol: string }
  | { kind: 'paren'; value: '(' | ')' };

export interface Template {
  id: string;
  difficulty: Difficulty;
  minLevel: number;
  slots: Slot[];
  expr: Expr;
}

export interface CatalogEntry {
  templateId: string;
  difficulty: Difficulty;
  minLevel: number;
  target: number;
  canonicalDigits: string;
}

export type SlotValues = Partial<Record<Slot, number>>;
