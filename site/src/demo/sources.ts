import type { Locale } from './blood.ts';

export interface Source {
  /** Its path in `demo/`, but for `locales/`. */
  readonly label: string;
  readonly code: string;
  /** The catalog of one locale, shown while the page is in it. */
  readonly locale?: Locale;
  /** The lines that use Parla, from 1. A file that is all Parla marks none. */
  readonly parla?: ReadonlyArray<number>;
}

/** What `parla` gives an app: its package, the enum of locales, and `t`. */
const PARLA = /\bparla\.|\bLocale\b|\.t\(|\.tag\(\)|\.text_direction\(\)/;

/** The lines of `code` that use Parla. */
export const parlaLines = (code: string): ReadonlyArray<number> =>
  code.split('\n').flatMap((line, index) => (PARLA.test(line) && !/^\s*\/\//.test(line) ? [index + 1] : []));
