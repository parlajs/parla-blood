#!/bin/sh
# Run it as `pnpm release:version`. Changesets writes only package.json, so this copies the version to the rest.
set -eu
cd "$(dirname "$0")"

changeset version
changesets-changelog-github-conventional format
version=$(node -p 'require("./package.json").version')

replace() {
  before=$2 version=$version perl -pi -e 's/\Q$ENV{before}\E\K[0-9.]+/$ENV{version}/' "$1"
  grep -qF "$2$version" "$1" || { echo "version.sh: no version to change in $1" >&2; exit 1; }
}
replace parla/package.blood 'version: "'
replace README.md 'parla-blood@v'
replace site/src/content/docs/getting-started.mdx 'parla-blood@v'
# The package's docs hold the version too
node site/agentDocs.ts
