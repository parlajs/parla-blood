# WebAssembly

Compile your messages for a browser, as this site does.

Messages need no operating system, so they run as `wasm32-unknown-unknown` and import nothing of the host. The [showcase](https://parlajs.github.io/parla-blood/showcase/) is built this way.

Export functions that write their text to memory JavaScript gives them:

```blood title="site/demo/wasm.blood"
namespace demo

priv const LOCALES: [Locale; 8] = [.En, .It, .De, .Es, .Ru, .Ar, .Ja, .Zh]

/// Writes `text` to `out` and gives its length in bytes, 0 where `out` is too short.
priv fn write(text: str, mut out: [u8]) -> u32 {
    let bytes: [u8] = text
    if bytes.len() > out.len() { return 0 }
    for i in 0..bytes.len() { out[i] = bytes[i] }
    bytes.len().to_u32()
}

@export("demo_text")
pub fn demo_text(message: u32, locale: u32, value: i32, mut out: [u8]) -> u32 {
    let at = LOCALES[(locale % 8).to_u64()]
    let number = value.to_i64()
    let text = match message {
        0 => Cart.Message.Items { count: number }.text(at),
        1 => Cart.Message.Place { rank: number }.text(at),
        _ => OrderError.Message.OutOfStock { product: "Chianti", left: number }.text(at),
    }
    write(text, mut out)
}

@export("demo_page")
pub fn demo_page(locale: u32, bottles: i32, mut out: [u8]) -> u32 {
    write(draw(State { locale: LOCALES[(locale % 8).to_u64()], bottles: bottles.to_i64() }), mut out)
}
```

Name them in `package.blood`, with `ffi: Ffi { symbols: ["demo_text", "demo_page"] }`, then build:

```sh
blood build demo --target wasm32-unknown-unknown --emit cdylib -o demo.wasm
```

In JavaScript, take memory from `blood_alloc`, call a function and decode the bytes:

```js
const { instance } = await WebAssembly.instantiateStreaming(fetch('demo.wasm'));
const { memory, blood_alloc, demo_text } = instance.exports;

const out = blood_alloc(1024, 16) >>> 0;
const size = demo_text(0, 1, 3, out, 1024);
new TextDecoder().decode(new Uint8Array(memory.buffer, out, size)); // 3 articoli nel carrello
```

The build needs LLVM's `wasm-ld`. Most of Apple's `clang` cannot target WebAssembly: the [README](https://github.com/parlajs/parla-blood#develop) has the setup for macOS.
