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
  readonly demo_page: (locale: number, bottles: number, out: number, size: number) => number;
}

export type Text = (message: Message, locale: Locale, value: number) => string;
export type Page = (locale: Locale, bottles: number) => string;

const SIZE = 1024;

/** What a function of `demo.wasm` writes to the memory it is given. */
function reader({ memory, blood_alloc: alloc }: Exports): (write: (out: number) => number) => string {
  const out = alloc(SIZE, 16) >>> 0;
  if (out === 0) {
    throw new Error('demo.wasm has no memory left');
  }
  const decoder = new TextDecoder();
  return (write) => {
    const size = write(out);
    // A new view each time: the memory may have grown
    return decoder.decode(new Uint8Array(memory.buffer, out, size));
  };
}

/** The messages of an instance of `demo.wasm`. */
export function readText(instance: WebAssembly.Instance): Text {
  const demo = instance.exports as unknown as Exports;
  const read = reader(demo);
  return (message, locale, value) =>
    read((out) => demo.demo_text(messages.indexOf(message), locales.indexOf(locale), value, out, SIZE));
}

/** The page of an instance of `demo.wasm`, as HTML. */
export function readPage(instance: WebAssembly.Instance): Page {
  const demo = instance.exports as unknown as Exports;
  const read = reader(demo);
  return (locale, bottles) => read((out) => demo.demo_page(locales.indexOf(locale), bottles, out, SIZE));
}

let started: Promise<WebAssembly.Instance> | undefined;

async function start(): Promise<WebAssembly.Instance> {
  const file = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/demo.wasm`);
  const { instance } = await WebAssembly.instantiateStreaming(file);
  return instance;
}

/** `demo.wasm`, compiled from Blood and started once. */
const load = (): Promise<WebAssembly.Instance> => (started ??= start());

export const loadText = async (): Promise<Text> => readText(await load());
export const loadPage = async (): Promise<Page> => readPage(await load());
