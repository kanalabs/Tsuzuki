#!/bin/sh
# Make placeholder vertical clips for local development (public/dev-media, git-ignored).
# Real episodes use Mux signed playback. Needs ffmpeg.
set -e
cd "$(dirname "$0")/.."
mkdir -p public/dev-media
i=0
for colors in "0xff4d2e:0x1a0a2e" "0x2e6bff:0x0a0f1a" "0xf2b632:0x2a0a0a" "0x3ccf91:0x081a14" "0xb04dff:0x120a1a" "0xff7aa8:0x1a0a10"; do
  out="public/dev-media/clip-$i.mp4"
  if [ ! -f "$out" ]; then
    c0=${colors%%:*}; c1=${colors##*:}
    ffmpeg -loglevel error -f lavfi -i "gradients=s=540x960:c0=$c0:c1=$c1:x0=0:y0=0:x1=540:y1=960:speed=0.015:duration=20:rate=24" \
      -c:v libx264 -preset veryfast -crf 32 -pix_fmt yuv420p -movflags +faststart -an "$out"
    echo "made $out"
  fi
  i=$((i + 1))
done
