#!/bin/bash
set -o physical -o errtrace -o errexit -o nounset -o pipefail
shopt -s failglob

installed_product_json="/Applications/Visual Studio Code.app/Contents/Resources/app/product.json"
installed_version=$(jq -r .version "$installed_product_json")
base_tag=$(git describe --tags --abbrev=0)

# NB: This used to get the latest release tag from VS Code and rebase to that version, making sure
# the installed VS Code version matched. But the latest release tag on github no longer gets
# reliably updated, so we just based everything on the installed version (which is arguably simpler
# anyway).
if [[ "$base_tag" = "$installed_version" ]]; then
	echo "No update, installed version is still $base_tag. Update the installed VS Code to the version you want to rebase to."
	if [[ "${1:-}" != "-f" ]]; then
		echo "Run with -f to force build anyway."
		exit
	fi
	echo "Building anyway due to force mode."
fi

git fetch upstream
# We start it up again below. This results in a clean build, so we don't have to worry
# about issues that often happen with watchers and large changes.
npm run kill-watchd

echo $'\n'"***** Rebasing from $base_tag onto $installed_version"
git rebase --onto "$installed_version" "$base_tag"

read -rp $'\nPress enter to verify git log\n'
git log && true # ignore pipefail

read -rp $'\n\n***** If git log looks good, press enter to run build\n'

# Copy product.json to product.overrides.json, disabling checksums
perl -pe 's|^	"checksums": \{$|	"zzchecksums": {|' "$installed_product_json" > product.overrides.json

# Ensure node version in .nvmrc is installed
mise install

echo $'\n***** Running npm install\n'
npm install

# Same as npm run compile (uses the default gulp task which is 'compie'),
# but the script for this in package.json allocates extra memory
npm run gulp

echo $'\n***** Running prelaunch\n'
node build/lib/preLaunch.ts

echo $'\n***** Done *****\n'
