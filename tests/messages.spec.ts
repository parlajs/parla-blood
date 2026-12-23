import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { icu } from '@parlajs/format-icu';
import { mf2 } from '@parlajs/format-mf2';
import { MessageFormat } from 'messageformat';
import type { Model } from 'messageformat';
import { describe, expect, it } from 'vitest';

import { literal, pascal, snake } from '../src/blood.ts';
import type { FormatAdapter } from '../src/index.ts';
import { generate } from '../src/index.ts';

import { check, createProject, printAll, TARGETS } from './runBlood.ts';

const LOCALES = ['en', 'it', 'pl'];
const COUNTS = [0, 1, 2, 5, 12, 22, 1000, 12_345, 1_000_000, -1, -3];
const NAMES = ['male', String.raw`Zoë "Z" $x \${y}`, ''];

type Args = Record<string, number | string>;

function compile(folder: string, format: FormatAdapter): void {
  generate({
    root: folder,
    locales: LOCALES,
    sourceLocale: 'en',
    outFile: 'app/messages.blood',
    bloodNamespace: 'app.messages',
    namespaces: { shop: { format, path: 'locales/{locale}.json' } },
  });
}

function project(
  name: string,
  { format, messages }: { format: FormatAdapter; messages: Readonly<Record<string, unknown>> },
): string {
  const folder = createProject(name);
  mkdirSync(path.join(folder, 'locales'));
  for (const locale of LOCALES) {
    writeFileSync(path.join(folder, `locales/${locale}.json`), JSON.stringify(messages));
  }
  compile(folder, format);
  return folder;
}

const toBlood = (value: number | string): string =>
  typeof value === 'string' ? literal(value) : String(value);

/** `format-icu` may declare an alias before the input it reads, which `messageformat` refuses. */
const inputsFirst = (message: Model.Message): Model.Message => ({
  ...message,
  declarations: message.declarations.toSorted((a, b) => (a.type < b.type ? -1 : 1)),
});

/** Every combination of the values of `count`, `rank` and `name` that `source` reads. */
function argsOf(source: string, { name: syntax }: FormatAdapter): Array<Args> {
  let all: Array<Args> = [{}];
  for (const [variable, values] of Object.entries({ count: COUNTS, rank: COUNTS, name: NAMES })) {
    if (new RegExp(String.raw`${syntax === 'icu' ? '{' : '[$]'}${variable}\b`).test(source)) {
      all = all.flatMap((args) => values.map((value) => ({ ...args, [variable]: value })));
    }
  }
  return all;
}

const ICU = {
  text: `It's 5$ — $name $5 "quoted" \\ back\u00A0space\nline`,
  plain: 'Hi {name}!',
  plural:
    '{count, plural, =0 {none} =1 {just one} one {# file} few {# pliki} many {# plików} other {# files}}',
  ordinal: '{rank, selectordinal, one {#st} two {#nd} few {#rd} many {#º} other {#th}}',
  select: '{name, select, male {He} other {They}}',
  both: '{name, select, male {He has {count, plural, one {# x} other {# xs}}} other {{name}: {count, plural, =2 {two} other {# ys}}}}',
  two: '{count, plural, one {a} other {# as}} and {rank, plural, =1 {b} one {one} other {# bs}}',
  number: '{count, number}',
  mixed: '{count} is {count, plural, one {one} other {#}}',
};

const MF2 = {
  plain: 'Hi {$name} {|literal|}',
  integer: '{$count :integer} {$rank :number}',
  match:
    '.input {$count :number} .match $count * {{{$count} files}} one {{{$count} file}} 0 {{none}}',
  order:
    '.input {$count :number} .input {$rank :integer} .match $count $rank * 1 {{any-1}} one * {{one-any}} 1 one {{1-one}} * * {{{$count} {$rank}}}',
  local:
    '.input {$rank :integer} .local $place = {$rank :integer select=ordinal} .match $place one {{{$rank}st}} * {{{$place}th}}',
  exact: '.input {$count :integer select=exact} .match $count 1 {{1}} * {{{$count}}}',
  alias: '.input {$name :string} .local $who = {$name} .match $who male {{he}} * {{{$who}}}',
};

describe.each([
  { format: icu, messages: ICU },
  { format: mf2, messages: MF2 },
])('$format.name', ({ format, messages }) => {
  it.each(TARGETS)('prints what messageformat prints, %s', async (target) => {
    const folder = project(`messages-${format.name}-${target}`, { format, messages });
    const cases = Object.entries(messages).flatMap(([key, source]) =>
      LOCALES.flatMap((locale) =>
        argsOf(source, format).map((args) => ({ key, source, locale, args })),
      ),
    );
    const printed = await printAll(
      { folder, target },
      cases.map(({ key, locale, args }) => {
        const values = Object.entries(args).map(([name, value]) => `, ${name}: ${toBlood(value)}`);
        return `messages.shop.${snake(key)}(.${pascal(locale)}${values.join('')})`;
      }),
    );

    const label = ({ key, locale, args }: (typeof cases)[number]): string =>
      `${key} ${locale} ${JSON.stringify(args)}`;
    const expected = cases.map((item) => {
      const message = new MessageFormat(item.locale, inputsFirst(format.parse(item.source)), {
        bidiIsolation: 'none',
      });
      return `${label(item)}: ${message.format(item.args)}`;
    });
    expect(cases.map((item, i) => `${label(item)}: ${printed[i]}`)).toStrictEqual(expected);
  });
});

describe('refusals', () => {
  it.each([
    ['a missing argument', 'count: 1', 'missing_struct_field'],
    ['an argument of another type', 'count: "1", name: "x"', 'type_mismatch'],
    ['a misspelled argument', 'count: 1, nome: "x"', 'extra_struct_field'],
  ])('blood refuses %s', async (_, args, code) => {
    const folder = project(`refused-${code}`, { format: icu, messages: { both: ICU.both } });
    const call = `namespace app\n\npub fn call() -> str { messages.shop.both(.En, ${args}) }\n`;
    writeFileSync(path.join(folder, 'app/call.blood'), call);
    await expect(check(folder)).resolves.toContain(code);
  });

  it.each([
    [icu, '{count, plural, offset:1 one {a} other {b}}', 'the option offset of :number'],
    [icu, '{when, date}', 'is not supported yet'],
    [mf2, '{#b}x{/b}', 'the markup b is not supported yet'],
    [mf2, '{$x :number minimumFractionDigits=2}', 'the option minimumFractionDigits of :number'],
    [mf2, '.input {$x :number} .match $x 1.5 {{a}} * {{b}}', 'the key 1.5 matches no integer'],
    [
      mf2,
      '.input {$x :number} .local $y = {$x :string} {{{$y}}}',
      'both as a string and as a number',
    ],
  ])('refuses what it cannot compile yet: %o %s', (format, message, error) => {
    expect(() => project('unsupported', { format, messages: { group: { message } } })).toThrow(
      new RegExp(String.raw`en\.json: group\.message: .*${error}`),
    );
  });

  it('keeps a dotted key apart from a group', () => {
    const messages = { 'a.b': 'dot', a: { b: 'group' } };
    expect(() => project('dots', { format: icu, messages })).not.toThrow();
  });

  it('refuses a message the source locale lacks', () => {
    const folder = project('extra', { format: icu, messages: { known: 'a' } });
    writeFileSync(path.join(folder, 'locales/pl.json'), JSON.stringify({ stray: 'b' }));
    expect(() => {
      compile(folder, icu);
    }).toThrow('shop: stray is in pl, but not in en');
  });

  it('refuses two names that are one in Blood', () => {
    const messages = { userName: 'a', user_name: 'b' };
    expect(() => project('names', { format: icu, messages })).toThrow(
      'are both shop.user_name in Blood',
    );
  });
});
