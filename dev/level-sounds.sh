#!/bin/bash
# Levels the sound effects: cuts silence at the start and brings every file's peak to -1 dB.
# Music is left alone. Safe to run again.
cd "$(dirname "$0")/../sounds" || exit 1
for f in *.mp3; do
  case "$f" in music-*) continue;; esac
  ffmpeg -hide_banner -loglevel error -y -i "$f" -af "silenceremove=start_periods=1:start_threshold=-45dB" -c:a pcm_s16le "/tmp/_lv.wav" || continue
  peak=$(ffmpeg -hide_banner -nostats -i /tmp/_lv.wav -af volumedetect -f null - 2>&1 | sed -nE 's/.*max_volume: (-?[0-9.]+) dB/\1/p')
  gain=$(echo "-1 - ($peak)" | bc -l)
  if [ "$(echo "$gain < 0.6 && $gain > -0.6" | bc -l)" = 1 ]; then continue; fi   # already level: do not re-encode
  ffmpeg -hide_banner -loglevel error -y -i /tmp/_lv.wav -af "volume=${gain}dB" -codec:a libmp3lame -q:a 3 "_$f" && mv "_$f" "$f"
  mean=$(ffmpeg -hide_banner -nostats -i "$f" -af volumedetect -f null - 2>&1 | sed -nE 's/.*mean_volume: (-?[0-9.]+) dB/\1/p')
  printf "%-14s gain %+6.1f dB   mean now %s dB\n" "$f" "$gain" "$mean"
done
rm -f /tmp/_lv.wav
