#!/usr/bin/env sh
# Rebuild every bale grade's textures from the user's photos (crops chosen 2026-12-13, see knowledge/story-v4.md).
# Crops are fractions of the source photo: front, side, top. Run from web-v4/.
set -e
B=../assets/photos/bales
run() { python -I scripts/make_bale_textures.py "$@" >/dev/null && echo "ok $1"; }
run swl      $B/swl2.JPG        "0.338,0.225,1,0.505" "0.338,0.56,1,0.895"  "0.22,0.075,0.98,0.23"
run occ      $B/occ.jpg         "0.06,0.31,0.74,0.61" "0.10,0.655,0.60,0.94" "0.24,0.05,0.80,0.28"
run ubc      $B/ubc.jpg         "0.02,0.14,0.74,0.49" "0.20,0.52,0.86,0.86" "0.0,0.52,0.7,0.86"
run hogged   $B/hoogedbooks.jpg "0.2,0.38,0.96,0.78"  "0.25,0.42,0.9,0.8"   "0.3,0.36,0.9,0.5"
run hws      $B/hws2.jpg        "0.08,0.21,0.95,0.6"  "0.1,0.61,0.75,0.98"  "0.12,0.02,0.95,0.19"
run mix      $B/mix.png         "0.12,0.12,0.88,0.46" "0.2,0.48,0.77,0.82"  "0.15,0.06,0.85,0.16"
run cupstock $B/cupstock2.jpg   "0.33,0.25,0.83,0.60" "0.38,0.6,0.85,0.97"  "0.42,0.03,0.8,0.2"
run ndlkc    $B/ndlkc.png       "0.05,0.1,0.38,0.45"  "0.25,0.55,0.55,0.9"  "0.64,0.1,0.97,0.48"
run cbs      $B/cbs.png         "0.5,0.6,0.8,0.93"    "0.55,0.13,0.83,0.45" "0.52,0.66,0.78,0.93"
run cores    $B/cores.png       "0.04,0.56,0.44,0.97" "0.14,0.58,0.44,0.97" "0.04,0.57,0.47,0.7"
