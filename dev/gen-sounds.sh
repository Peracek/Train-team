#!/bin/bash
# Generates the game's sound effects and music with ElevenLabs into ../sounds.
# Needs ELEVENLABS_API_KEY in ../.env. Skips files that already exist; delete one to regenerate it.
cd "$(dirname "$0")/.." || exit 1
set -a; . ./.env; set +a
[ -n "$ELEVENLABS_API_KEY" ] || { echo "no ELEVENLABS_API_KEY in .env"; exit 1; }
sfx() {  # name seconds prompt
  [ -s "sounds/$1.mp3" ] && return
  code=$(curl -s -o "sounds/$1.mp3" -w '%{http_code}' -X POST https://api.elevenlabs.io/v1/sound-generation \
    -H "xi-api-key: $ELEVENLABS_API_KEY" -H 'Content-Type: application/json' \
    -d "{\"text\": \"$3\", \"duration_seconds\": $2, \"prompt_influence\": 0.4}")
  if [ "$code" != 200 ]; then echo "$1: HTTP $code $(head -c 300 "sounds/$1.mp3")"; rm -f "sounds/$1.mp3"; else echo "$1: ok"; fi
}
music() {  # name milliseconds prompt
  [ -s "sounds/$1.mp3" ] && return
  code=$(curl -s -o "sounds/$1.mp3" -w '%{http_code}' -X POST https://api.elevenlabs.io/v1/music \
    -H "xi-api-key: $ELEVENLABS_API_KEY" -H 'Content-Type: application/json' \
    -d "{\"prompt\": \"$3\", \"music_length_ms\": $2, \"force_instrumental\": true}")
  if [ "$code" != 200 ]; then echo "$1: HTTP $code $(head -c 300 "sounds/$1.mp3")"; rm -f "sounds/$1.mp3"; else echo "$1: ok"; fi
}
sfx whistle 1.2 "High-pitched steam locomotive whistle, two quick bright toot-toot blasts, shrill and airy" &
sfx hit 0.6 "Loud pickaxe hitting a rock once, hard metallic clank with a stony crack, close up, punchy" &
sfx smash 1.2 "Big rock cracking and crumbling into pieces, short" &
sfx rail 0.7 "Heavy metal rail dropped onto wooden railway sleepers, one solid clank" &
sfx plank 0.6 "Wooden plank dropped onto a wooden bridge, one knock" &
sfx moo 1.5 "A single friendly cow moo" &
wait
sfx unicorn 2 "Magical sparkling fairy chime, glittering harp glissando going up, happy" &
sfx splash 1.5 "Bucket of water thrown on a fire, splash and sizzle" &
sfx coal 1.2 "Shovel of coal thrown into a steam engine furnace, gritty scrape and whoosh" &
sfx bell 1.5 "Train station bell, two bright dings" &
sfx lever 0.6 "Heavy metal railway switch lever, one mechanical clunk" &
sfx win 3 "Short happy victory fanfare for a children's game, brass and glockenspiel" &
wait
sfx chop 0.6 "Axe chopping into a wooden log once, solid woody thunk, close up, punchy" &
sfx woodbreak 1.2 "Wooden log splitting and cracking apart, wood splinters falling" &
sfx load 0.7 "Wooden crate landing on a wooden cart, thump" &
sfx bridge 1 "Metal ratchet mechanism clicking quickly, then a heavy wooden thud, no voice, no creaking" &
music music-day 70000 "Cheerful playful instrumental music for a children's train game. Acoustic guitar, ukulele, glockenspiel, light brushed drums with a gentle chugging train rhythm. Warm, bouncy, medium tempo, loops smoothly, no vocals." &
music music-night 70000 "Calm cozy instrumental music for a children's game on a snowy night. Soft celesta, music box, gentle sleigh bells, warm strings, slow chugging rhythm. Peaceful and magical, loops smoothly, no vocals." &
wait
./dev/level-sounds.sh
