#!/bin/sh
# Compiles a namespace of 1000 texts in 10 languages, whose catalogs differ in order: a slower macro spends Blood's budget.
set -eu
cd "$(dirname "$0")/.."
rm -rf build/limits
mkdir -p build/limits/big
cp -R parla build/limits/
grep toolchain workspace.blood | sed 's/members: \[[^]]*\]/members: ["parla", "big"]/' > build/limits/workspace.blood
printf 'Package {\n    name: "big"\n    deps: [Dep { name: "parla" }]\n}\n' > build/limits/big/package.blood
awk 'BEGIN {
    count = split("En It De Es Fr Pl Ru Ar Ja Zh", locales, " ")
    print "namespace big\n\n@derive(Copy, parla.Locale) pub enum Locale { En, It, De, Es, Fr, Pl, Ru, Ar, Ja, Zh }\n"
    fields = "locale: Locale"
    for (l = 1; l <= count; l++) {
        print "pub struct " locales[l] "Items {"
        for (i = 0; i < 1000; i++) {
            key = l % 2 ? i : 999 - i
            print "    item_" key ": str = \"The old iron sword of the north " key "\","
        }
        print "}\n"
        fields = fields ", " tolower(locales[l]) ": " locales[l] "Items"
    }
    print "@derive(parla.Icu) pub struct Items { " fields " }"
}' > build/limits/big/items.blood
cd build/limits
blood check
