# Plurals and selects

Cardinal, ordinal and exact plurals, and selects on a string.

## Plurals

`plural` picks a text by a number, and `#` prints that number:

```blood
// en
items: str = "{count, plural, =0 {No items} one {# item} other {# items}}",
// pl
items: str = "{count, plural, =0 {Brak} one {# produkt} few {# produkty} many {# produktów} other {# produktu}}",
```

- `zero`, `one`, `two`, `few`, `many` and `other` are Unicode's categories. Each language uses its own: Polish has four, Japanese one.
- `=0` matches the exact number, and wins over a category.
- `other` is required.

## Ordinals

`selectordinal` does the same for a rank:

```blood
place: str = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
```

## Selects

`select` picks by a string:

```blood
access: str = "{role, select, admin {Full access} other {Read only}}",
```

They nest, and a text may have several.

## Writing a brace

A `'` before `{`, `}`, `<`, `>` or, inside a plural, `#` starts a quote: `'{'` prints a brace. Write `''` for an apostrophe before one of these, as in `L''#`.
