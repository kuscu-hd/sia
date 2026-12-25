#!/usr/bin/env bash
# Erzeugt responsive WebP-Varianten + Social-Preview aus den Original-PNGs.
# Nur lokal nötig, wenn Bilder getauscht werden (benötigt cwebp + ImageMagick).
# Ergebnis liegt in src/images/web/ und wird mit eingecheckt.
set -euo pipefail
cd "$(dirname "$0")/../src/images"
mkdir -p web

declare -a MAP=(
  "01_gewerbe_hero.png:hero"
  "02_architektur_ankauf.png:ankauf"
  "03_gewerbehalle_entwicklung.png:entwicklung"
  "04_leere_flaeche_vermietung.png:vermietung"
)
WIDTHS=(640 960 1280 1672)

for entry in "${MAP[@]}"; do
  src="${entry%%:*}"; slug="${entry##*:}"
  for w in "${WIDTHS[@]}"; do
    cwebp -quiet -q 78 -m 6 -resize "$w" 0 -metadata none "$src" -o "web/${slug}-${w}.webp"
  done
  echo "✓ $slug"
done

# Social-Preview (Open Graph) 1200x630 JPG
magick 01_gewerbe_hero.png -resize 1200x675^ -gravity center -extent 1200x630 -strip -quality 80 web/og-image.jpg
echo "✓ og-image.jpg"
