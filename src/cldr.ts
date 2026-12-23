import { createRequire } from 'node:module';

import { literal, pascal, snake } from './blood.ts';

export type PluralType = 'cardinal' | 'ordinal';

type Rules = Readonly<Record<string, string>>;

interface Numbers {
  readonly defaultNumberingSystem: string;
  readonly minimumGroupingDigits: string;
  readonly 'symbols-numberSystem-latn': { readonly group: string; readonly minusSign: string };
  readonly 'decimalFormats-numberSystem-latn': { readonly standard: string };
}

const load = createRequire(import.meta.url) as (path: string) => unknown;

/** `pt-BR`, then `pt`. */
function lookup(locale: string): Array<string> {
  const tags = locale.split('-');
  return tags.map((_, i) => tags.slice(0, tags.length - i).join('-'));
}

function pluralRules(locale: string, type: PluralType): Rules {
  const file = type === 'cardinal' ? 'plurals' : 'ordinals';
  const { supplemental } = load(`cldr-core/supplemental/${file}.json`) as {
    supplemental: Readonly<Record<string, Readonly<Record<string, Rules>>>>;
  };
  const known = supplemental[`plurals-type-${type}`] ?? {};
  const tag = lookup(locale).find((candidate) => Object.hasOwn(known, candidate));
  const rules = tag === undefined ? undefined : known[tag];
  if (rules === undefined) {
    throw new Error(`CLDR has no ${type} plural rules for ${locale}`);
  }
  return rules;
}

function numbersOf(locale: string): Numbers {
  for (const tag of lookup(locale)) {
    try {
      const { main } = load(`cldr-numbers-full/main/${tag}/numbers.json`) as {
        main: Readonly<Record<string, { readonly numbers: Numbers }>>;
      };
      const numbers = main[tag]?.numbers;
      if (numbers) {
        return numbers;
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') {
        throw error;
      }
    }
  }
  throw new Error(`CLDR has no numbers for ${locale}`);
}

/** One relation, `n % 10 = 2..4`, on an integer: a Blood condition, or its answer. */
function relation(text: string): string | boolean {
  const match = /^(?<operand>[a-z])(?: % (?<mod>\d+))? (?<sign>!?=) (?<ranges>[\d.,]+)$/.exec(text);
  const { operand = '', mod, sign, ranges = '' } = match?.groups ?? {};
  if (!'nivwftce'.includes(operand) || operand === '') {
    throw new Error(`unknown plural rule: ${text}`);
  }
  const bounds = ranges.split(',').map((range) => {
    const [from = '', to = from] = range.split('..');
    return [from, to] as const;
  });
  // An integer has no decimals and no exponent, so every operand but `n` and `i` is 0.
  if (operand !== 'n' && operand !== 'i') {
    return bounds.some(([from]) => from === '0') === (sign === '=');
  }
  const value = mod === undefined ? 'n' : `n % ${mod}`;
  const tests = bounds.map(([from, to]) => {
    if (from === to) {
      return `${value} == ${from}`;
    }
    return from === '0' ? `${value} <= ${to}` : `(${value} >= ${from} && ${value} <= ${to})`;
  });
  const any = tests.length === 1 ? (tests[0] ?? '') : `(${tests.join(' || ')})`;
  return sign === '=' ? any : `!(${any})`;
}

function all(text: string): string | boolean {
  const relations = text.split(' and ').map((part) => relation(part));
  const left = relations.filter((part) => typeof part === 'string');
  return !relations.includes(false) && (left.length === 0 || left.join(' && '));
}

/** A whole rule, as `relation`. */
function condition(rule: string): string | boolean {
  const [text = ''] = rule.split('@');
  const clauses = text
    .trim()
    .split(' or ')
    .map((part) => all(part));
  const left = clauses.filter((part) => typeof part === 'string');
  return clauses.includes(true) || (left.length > 0 && left.join(' || '));
}

export const pluralName = (locale: string, type: PluralType): string => `${type}_${snake(locale)}`;

/** The Blood function that gives an integer's plural category. */
export function pluralFunction(locale: string, type: PluralType): string {
  const branches: Array<string> = [];
  for (const [name, rule] of Object.entries(pluralRules(locale, type))) {
    const category = name.replace('pluralRule-count-', '');
    const test = category === 'other' ? true : condition(rule);
    if (test === true) {
      branches.push(`{ .${pascal(category)} }`);
      break;
    }
    if (test !== false) {
      branches.push(`if ${test} { .${pascal(category)} }`);
    }
  }
  const [only = ''] = branches;
  const body =
    branches.length === 1
      ? `    ${only.slice(2, -2)}`
      : `    let n = vena.magnitude(value)\n    ${branches.join('\n    else ')}`;
  return `pub fn ${pluralName(locale, type)}(value: i64) -> vena.Category {\n${body}\n}`;
}

export const integerName = (locale: string): string => `integer_${snake(locale)}`;

/** The Blood function that writes an integer as the locale does. */
export function integerFunction(locale: string): string {
  const numbers = numbersOf(locale);
  if (numbers.defaultNumberingSystem !== 'latn') {
    throw new Error(
      `the digits of ${locale} (${numbers.defaultNumberingSystem}) are not supported yet`,
    );
  }
  const { group, minusSign } = numbers['symbols-numberSystem-latn'];
  const [whole = ''] = numbers['decimalFormats-numberSystem-latn'].standard.split('.');
  const groups = whole.split(',').slice(1);
  const first = groups.at(-1)?.length;
  if (first === undefined) {
    throw new Error(`the number pattern of ${locale} is not supported yet: ${whole}`);
  }
  const rest = groups.length > 1 ? groups[0]?.length : first;
  return `pub fn ${integerName(locale)}(value: i64) -> str {
    vena.integer(value, vena.IntegerStyle {
        separator: ${literal(group)}, minus: ${literal(minusSign)}
        first: ${first}, rest: ${rest}, min_leading: ${numbers.minimumGroupingDigits}
    })
}`;
}
