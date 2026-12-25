# Errors that translate

Fail with a message that has a text in every language.

In Blood an error is a value, and so is a message. So a message can be the error:

```blood
namespace app.locales.en
pub struct OrderError {
    out_of_stock: str = "Only {left, plural, one {# bottle} other {# bottles}} of {product} left",
}

namespace app.locales.it
pub struct OrderError {
    out_of_stock: str = "{left, plural, one {Resta solo # bottiglia} other {Restano solo # bottiglie}} di {product}",
}

namespace app
@derive(parla.Icu) pub struct OrderError {
    locale: Locale,
    en: locales.en.OrderError,
    it: locales.it.OrderError,
}
```

The code that fails knows nothing of languages:

```blood
fn order(product: str, wanted: i64, left: i64) fails { OrderError.Message } {
    if wanted > left { fail OrderError.Message.OutOfStock { product: product.clone(), left } }
}
```

The code that shows the error writes it in the [page's](locales.md#the-page):

```blood
try { order("Chianti", 3, 1)? } catch {
    error => std.sys.Stdio.write_out("${OrderError.t(error)}\n")?,
}
// Resta solo 1 bottiglia di Chianti
```

An error exists once its text does, in every language, so nobody meets one that says nothing.
