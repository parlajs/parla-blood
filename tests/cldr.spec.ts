import { readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { integerFunction, integerName, pluralFunction, pluralName } from '../src/cldr.ts';
import type { PluralType } from '../src/cldr.ts';

import { createProject, printAll, TARGETS } from './runBlood.ts';

const require = createRequire(import.meta.url);

interface Supplemental {
  readonly supplemental: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

const { supplemental: cardinals } = require('cldr-core/supplemental/plurals.json') as Supplemental;
const { supplemental: ordinals } = require('cldr-core/supplemental/ordinals.json') as Supplemental;

/** The languages with rules in CLDR that Node knows too: it answers for its own locale otherwise. */
const pluralLocales = (type: PluralType): Array<string> =>
  Object.keys({ ...cardinals, ...ordinals }[`plurals-type-${type}`] ?? {}).filter(
    (locale) => Intl.PluralRules.supportedLocalesOf(locale).length > 0,
  );

/** The locales Node has by this very name, not by falling back, that write Latin digits. */
function integerLocales(): Array<string> {
  const main = path.join(path.dirname(require.resolve('cldr-numbers-full/package.json')), 'main');
  return readdirSync(main).filter((tag) => {
    const { locale, numberingSystem } = new Intl.NumberFormat(tag).resolvedOptions();
    return locale === tag && numberingSystem === 'latn';
  });
}

const COUNTS = [
  Array.from({ length: 130 }, (_, n) => n),
  [180, 200, 201, 211, 800, 1000, 1001, 1011, 10_000, 100_000, 1_000_000, 2_000_000, 1_000_001],
  [-1, -2, -5, -11],
].flat();

const CATEGORIES = `priv fn categories(pick: i64 -> vena.Category) -> str {
    let out = ""
    let counts: Vec<i64> = [${COUNTS.join(', ')}]
    for count in counts {
        out.push(match pick(count) {
            .Zero => "zero ",
            .One => "one ",
            .Two => "two ",
            .Few => "few ",
            .Many => "many ",
            .Other => "other ",
        })
    }
    out
}`;

describe.each(TARGETS)('generated locale functions, %s', (target) => {
  it.each<PluralType>(['cardinal', 'ordinal'])(
    'pick the %s category Intl picks, in every language',
    async (type) => {
      const locales = pluralLocales(type);
      expect(locales.length).toBeGreaterThan(80);

      const folder = createProject(`cldr-${type}-${target}`);
      const functions = locales.map((locale) => pluralFunction(locale, type));
      writeFileSync(
        path.join(folder, 'app/plurals.blood'),
        `namespace app\n\n${[CATEGORIES, ...functions].join('\n\n')}\n`,
      );
      const printed = await printAll(
        { folder, target },
        locales.map((locale) => `categories { n => ${pluralName(locale, type)}(n) }`),
      );

      const expected = locales.map((locale) => {
        const rules = new Intl.PluralRules(locale, { type });
        return `${locale}: ${COUNTS.map((count) => `${rules.select(count)} `).join('')}`;
      });
      expect(locales.map((locale, i) => `${locale}: ${printed[i]}`)).toStrictEqual(expected);
    },
  );

  it('write integers as Intl does, in every locale with Latin digits', async () => {
    const locales = integerLocales();
    expect(locales.length).toBeGreaterThan(300);

    const folder = createProject(`cldr-integers-${target}`);
    writeFileSync(
      path.join(folder, 'app/integers.blood'),
      `namespace app\n\n${locales.map((locale) => integerFunction(locale)).join('\n\n')}\n`,
    );
    const values = [0, 999, 1000, 12_345, -1_234_567_890];
    const cases = locales.flatMap((locale) => values.map((value) => ({ locale, value })));
    const printed = await printAll(
      { folder, target },
      cases.map(({ locale, value }) => `${integerName(locale)}(${value})`),
    );

    expect(cases.map(({ locale }, i) => `${locale}: ${printed[i]}`)).toStrictEqual(
      cases.map(({ locale, value }) => `${locale}: ${new Intl.NumberFormat(locale).format(value)}`),
    );
  });
});
