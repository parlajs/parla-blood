import type { Locale, Message } from './blood.ts';

const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];

const calls: Record<Message, readonly [before: string, after: string]> = {
  items: ['Cart.Message.<b>Items</b> { count: ', ' }.text(locale)'],
  place: ['Cart.Message.<b>Place</b> { rank: ', ' }.text(locale)'],
  outOfStock: ['OrderError.Message.<b>OutOfStock</b> { product: "Chianti", left: ', ' }.text(locale)'],
};

/** The Blood that gives a message's text, as HTML. */
export const callOf = (message: Message, value: number): string => calls[message].join(`<i>${value}</i>`);

export const nameOf = (locale: Locale): string =>
  new Intl.DisplayNames(locale, { type: 'language' }).of(locale) ?? locale;

interface Form {
  readonly name: string;
  /** Whether the value takes it. */
  readonly current: boolean;
}

/** The plural forms a language has for a message. */
export function formsOf(locale: Locale, message: Message, value: number): ReadonlyArray<Form> {
  const rules = new Intl.PluralRules(locale, { type: message === 'place' ? 'ordinal' : 'cardinal' });
  const known: ReadonlyArray<string> = rules.resolvedOptions().pluralCategories;
  const current = rules.select(value);
  return FORMS.filter((name) => known.includes(name)).map((name) => ({ name, current: name === current }));
}
