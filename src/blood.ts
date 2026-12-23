// `blood` lexes these as keywords wherever a name could be.
const KEYWORDS: ReadonlySet<string> = new Set(
  (
    'all as assert break buf bundle catch const continue copy default defer dyn else ' +
    'ensures enum errdefer extern fail fails false fn for fork from if impl in is layer let ' +
    'linear loop match move mut namespace needs priv prop provide pub quote race race_ok recur ' +
    'region requires return scope self service shareable simd struct test trait true try type ' +
    'view where while with_timeout'
  ).split(' '),
);

/** A key or variable as a Blood name, `userName` → `user_name`. */
export function snake(name: string): string {
  const words = name
    .replaceAll(/(?<=[a-z\d])(?=[A-Z])/g, '_')
    .replaceAll(/[^A-Za-z\d]+/g, '_')
    .replaceAll(/^_+|_+$/g, '')
    .toLowerCase();
  if (words === '' || /[^\p{ASCII}]/u.test(name)) {
    throw new Error(`"${name}" cannot name anything in Blood: use ASCII letters and digits`);
  }
  if (/^\d/.test(words)) {
    return `n${words}`;
  }
  return KEYWORDS.has(words) ? `${words}_` : words;
}

/** `user_name` → `UserName`, for types and variants. */
export function pascal(name: string): string {
  return snake(name)
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

const ESCAPES: Readonly<Record<string, string>> = {
  '\\': String.raw`\\`,
  '"': String.raw`\"`,
  '\n': String.raw`\n`,
  '\r': String.raw`\r`,
  '\t': String.raw`\t`,
  $: '$$',
};

/** The inside of a string literal. What an editor would not show is written as its code point. */
export function escape(text: string): string {
  return text.replaceAll(
    /[\\"$]|[^\P{C}]|[^\P{Z} ]/gu,
    (char) => ESCAPES[char] ?? String.raw`\u{${(char.codePointAt(0) ?? 0).toString(16)}}`,
  );
}

export const literal = (text: string): string => `"${escape(text)}"`;

export const indent = (code: string): string => code.replaceAll(/^(?=.)/gm, '    ');
