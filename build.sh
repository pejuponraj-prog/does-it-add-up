#!/bin/sh
# Copies the open browser runtime and the fonts in, and writes the published agent files.
# Needs Node.js 22 or newer, npm, git and tar.
set -eu
REVISION=9211d76cf2d532b027127bc1aca3ef78b112964b
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git init -q "$work/web"
git -C "$work/web" fetch -q --depth 1 https://github.com/cognizant-ai-labs/agentic-web "$REVISION"
git -C "$work/web" checkout -q FETCH_HEAD
skill="$work/web/skills/agentify-website"
rm -rf runtime fonts
cp -R "$skill/runtime" runtime
mkdir fonts
for font in sans mono; do
  (cd "$work" && npm pack --silent "@fontsource/ibm-plex-$font@6.0.2" >/dev/null && mkdir "$font" && tar xzf "fontsource-ibm-plex-$font-6.0.2.tgz" -C "$font")
  cp "$work/$font/package/files/ibm-plex-$font-latin-400-normal.woff2" "$work/$font/package/files/ibm-plex-$font-latin-600-normal.woff2" fonts/
  cp "$work/$font/package/LICENSE" "fonts/ibm-plex-$font-LICENSE.txt"
done
node "$skill/scripts/build_network.mjs" does_it_add_up.hocon --manifest agent-manifest.json
