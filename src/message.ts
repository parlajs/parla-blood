import type { Model } from 'messageformat';

export type Kind = 'integer' | 'string';

/** What picks a variant: the variable's own value, or its plural category. */
export type Matcher = 'cardinal' | 'exact' | 'ordinal' | 'string';

export interface Selector {
  readonly variable: string;
  readonly by: Matcher;
}

export type Part = string | { readonly variable: string };

export interface Variant {
  /** One per selector; `undefined` takes anything. */
  readonly keys: ReadonlyArray<string | undefined>;
  readonly parts: ReadonlyArray<Part>;
}

export interface Message {
  /** `undefined` for a variable no function types. */
  readonly variables: ReadonlyMap<string, Kind | undefined>;
  readonly selectors: ReadonlyArray<Selector>;
  /** Best match first, the one that takes anything last. */
  readonly variants: ReadonlyArray<Variant>;
}

const CATEGORIES: ReadonlySet<string> = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const MATCHERS: Readonly<Record<string, Matcher>> = {
  plural: 'cardinal',
  ordinal: 'ordinal',
  exact: 'exact',
};

export const isCategory = (key: string): boolean => CATEGORIES.has(key);

type Declared = { readonly text: string } | { readonly variable: string; readonly by?: Matcher };

function matcherOf({ name, options = {} }: Model.FunctionRef): Matcher {
  if (name !== 'string' && name !== 'number' && name !== 'integer') {
    throw new Error(`:${name} is not supported yet`);
  }
  const { select, ...others } = options;
  const [other] = name === 'string' ? Object.keys(options) : Object.keys(others);
  if (other !== undefined) {
    throw new Error(`the option ${other} of :${name} is not supported yet`);
  }
  if (name === 'string') {
    return 'string';
  }
  if (select === undefined) {
    return 'cardinal';
  }
  const matcher = select.type === 'literal' ? MATCHERS[select.value] : undefined;
  if (matcher === undefined) {
    throw new Error(`select of :${name} takes plural, ordinal or exact`);
  }
  return matcher;
}

/** The one kind a variable has wherever it is read. */
export function mergeKinds({
  variable,
  kinds: [a, b],
}: {
  readonly variable: string;
  readonly kinds: readonly [Kind | undefined, Kind | undefined];
}): Kind | undefined {
  if (a !== undefined && b !== undefined && a !== b) {
    throw new Error(`${variable} is read both as a string and as a number`);
  }
  return a ?? b;
}

/** Keeps what the message's declarations say of each name, and collects its variables. */
class Scope {
  readonly variables = new Map<string, Kind | undefined>();
  readonly #declared = new Map<string, Declared>();

  declare({ name, value, type }: Model.Declaration): void {
    // An input declares its own name, so it must not find itself.
    this.#declared.set(name, type === 'input' ? this.#read(value, name) : this.resolve(value));
  }

  resolve(expression: Model.Expression): Declared {
    const { arg, functionRef } = expression;
    if (arg?.type === 'variable') {
      return this.#read(expression, arg.name);
    }
    if (arg === undefined || (functionRef !== undefined && functionRef.name !== 'string')) {
      throw new Error(`:${functionRef?.name} needs a variable`);
    }
    return { text: arg.value };
  }

  #read({ functionRef }: Model.Expression, name: string): Declared {
    const declared = this.#declared.get(name) ?? { variable: name };
    if ('text' in declared) {
      if (functionRef) {
        throw new Error(`:${functionRef.name} needs a variable, and $${name} is a text`);
      }
      return declared;
    }
    const by = functionRef ? matcherOf(functionRef) : declared.by;
    const { variable } = declared;
    this.#type(variable, by);
    return by === undefined ? { variable } : { variable, by };
  }

  #type(variable: string, by: Matcher | undefined): void {
    const known = this.variables.get(variable);
    const kind = by && (by === 'string' ? 'string' : 'integer');
    this.variables.set(variable, mergeKinds({ variable, kinds: [known, kind] }));
  }
}

function partsOf(pattern: Model.Pattern, scope: Scope): Array<Part> {
  return pattern.map((part) => {
    if (typeof part === 'string') {
      return part;
    }
    if (part.type === 'markup') {
      throw new Error(`the markup ${part.name} is not supported yet`);
    }
    const value = scope.resolve(part);
    return 'text' in value ? value.text : { variable: value.variable };
  });
}

function keyOf(key: Model.CatchallKey | Model.Literal, { by }: Selector): string | undefined {
  if (key.type === '*') {
    return undefined;
  }
  const { value } = key;
  if (by === 'string' || (by !== 'exact' && isCategory(value))) {
    return value;
  }
  if (!/^(?:0|-?[1-9]\d*)$/.test(value) || BigInt.asIntN(64, BigInt(value)) !== BigInt(value)) {
    throw new Error(`the key ${value} matches no integer`);
  }
  return value;
}

/** MF2 prefers an exact key to a category and a category to `*`, the first selector's most. */
function rank(key: string | undefined, by: Matcher): number {
  if (key === undefined) {
    return 2;
  }
  return by !== 'string' && isCategory(key) ? 1 : 0;
}

/** Reads one message of the MF2 data model, or throws where it needs what is not supported yet. */
export function readMessage(model: Model.Message): Message {
  const scope = new Scope();
  for (const declaration of model.declarations) {
    scope.declare(declaration);
  }
  if (model.type === 'message') {
    const variants = [{ keys: [], parts: partsOf(model.pattern, scope) }];
    return { variables: scope.variables, selectors: [], variants };
  }

  const selectors = model.selectors.map((selector): Selector => {
    const value = scope.resolve({ type: 'expression', arg: selector });
    if ('text' in value || value.by === undefined) {
      throw new Error(`the selector $${selector.name} needs a function`);
    }
    return { variable: value.variable, by: value.by };
  });
  const variants = model.variants
    .map(({ keys, value }): Variant => {
      const read = selectors.map((selector, i) => keyOf(keys[i] ?? { type: '*' }, selector));
      return { keys: read, parts: partsOf(value, scope) };
    })
    .toSorted((a, b) => {
      const ranks = selectors.map(({ by }, i) => rank(a.keys[i], by) - rank(b.keys[i], by));
      return ranks.find((difference) => difference !== 0) ?? 0;
    });
  if (!variants.at(-1)?.keys.every((key) => key === undefined)) {
    throw new Error('a variant that takes anything is missing');
  }
  return { variables: scope.variables, selectors, variants };
}
