#!/bin/bash
set -o physical -o errtrace -o errexit -o nounset -o pipefail
shopt -s failglob

./rebase-latest.sh "$@" && ./build-release.sh
