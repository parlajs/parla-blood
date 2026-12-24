/** The demo's locales, in the order `demo/wasm.blood` counts them. */
export const locales = ['en', 'it', 'de', 'es', 'ru', 'ar', 'ja', 'zh'] as const;

/** The demo's messages, in the order `demo/wasm.blood` counts them. */
export const messages = ['items', 'place', 'outOfStock'] as const;

export type Locale = (typeof locales)[number];
export type Message = (typeof messages)[number];

interface Exports {
  readonly memory: WebAssembly.Memory;
  readonly blood_alloc: (size: number, align: number) => number;
  readonly demo_text: (
    message: number,
    locale: number,
    value: number,
    out: number,
    size: number,
  ) => number;
}

export type Text = (message: Message, locale: Locale, value: number) => string;

const SIZE = 1024;

/** The messages of an instance of `demo.wasm`. */
export function readText(instance: WebAssembly.Instance): Text {
  const { memory, blood_alloc: alloc, demo_text: write } = instance.exports as unknown as Exports;
  const out = alloc(SIZE, 16) >>> 0;
  if (out === 0) {
    throw new Error('demo.wasm has no memory left');
  }
  const decoder = new TextDecoder();
  return (message, locale, value) => {
    const size = write(messages.indexOf(message), locales.indexOf(locale), value, out, SIZE);
    // A new view each time: the memory may have grown
    return decoder.decode(new Uint8Array(memory.buffer, out, size));
  };
}

let started: Promise<Text> | undefined;

async function start(): Promise<Text> {
  const file = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/demo.wasm`);
  const { instance } = await WebAssembly.instantiateStreaming(file);
  return readText(instance);
}

/** The messages, compiled from Blood and started once. */
export const loadText = (): Promise<Text> => (started ??= start());
