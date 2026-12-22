#!/usr/bin/env bash
# Uygulamayı derleyip docs/ klasörüne koyar. GitHub Pages bu depoda main dalının docs/ klasöründen yayınlar:
# https://erenyildirim112-dev.github.io/nota-defteri/
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
rm -rf docs
cp -r dist docs
touch docs/.nojekyll
echo "Hazır: docs/  → commit + push sonrası https://erenyildirim112-dev.github.io/nota-defteri/"
