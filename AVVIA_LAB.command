#!/bin/zsh

cd "$(dirname "$0")" || exit 1
LAB_PORT=8790

echo "TRIDENT FEDERATION LAB"
echo "Apertura su http://localhost:${LAB_PORT}"
echo "Per fermare il laboratorio premi Ctrl+C."

open "http://localhost:${LAB_PORT}"
python3 -m http.server "${LAB_PORT}" --bind 127.0.0.1
