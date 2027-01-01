# Getting started

Install parla, write a catalog per language and print a first message.

You need Blood 0.0.29.

1. **Add the package** to yours:

   ```sh
   blood pkg add github:parlajs/parla-blood@v0.11.0 --path parla
   blood pkg lock
   ```

2. **Write a catalog per language**: a struct whose fields are the texts.

   ```blood title="locales/en/cart.blood"
   namespace app.locales.en

   pub struct Cart {
       items: str = "{count, plural, one {# item} other {# items}}",
   }
   ```

   ```blood title="locales/it/cart.blood"
   namespace app.locales.it

   pub struct Cart {
       items: str = "{count, plural, one {# articolo} other {# articoli}}",
   }
   ```

3. **Name your locales and the namespace**:

   ```blood title="messages.blood"
   namespace app

   @derive(Copy, Eq, parla.Locale) pub enum Locale { En, It }

   @derive(parla.Icu) pub struct Cart {
       locale: Locale,
       en: locales.en.Cart,
       it: locales.it.Cart,
   }
   ```

   The macro reads both catalogs and writes `Cart.Message`, with a variant `Items { count: i64 }`, and `Cart.t`, which writes one.

4. **Print it**:

   ```blood title="main.blood"
   namespace app

   pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
       provide { Locale.Page(.It) } {
           std.sys.Stdio.write_out("${Cart.t(.Items { count: 12345 })}\n")?
       }
   }
   ```

   ```sh
   blood run app.main # 12.345 articoli
   ```

Next: [messages](guide/messages.md), or the [whole example](https://github.com/parlajs/parla-blood/tree/main/example).
