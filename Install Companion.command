#!/bin/zsh
set -eu
cd "${0:A:h}"
python3 native/setup.py
printf '\nNext, open chrome://extensions in Google Chrome.\nTurn on Developer mode and choose Load unpacked.\nSelect this folder containing manifest.json\n%s\n' "$PWD"
open -R "$PWD"
