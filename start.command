#!/bin/zsh
cd "$(dirname "$0")"
(sleep 1; open -a "Google Chrome" http://localhost:8791) &
exec python3 -m http.server 8791 --bind 127.0.0.1
