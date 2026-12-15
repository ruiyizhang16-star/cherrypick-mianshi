#!/bin/bash
# One-time setup on a fresh Ubuntu container
set -e
command -v ffmpeg >/dev/null || sudo apt-get install -y -q ffmpeg
fc-list | grep -q "Noto Sans CJK SC" || sudo apt-get install -y -q fonts-noto-cjk
python3 -c "import numpy, scipy, PIL" 2>/dev/null || pip install -q numpy scipy pillow
python3 "$(dirname "$0")/lib/synth.py" "$(dirname "$0")/assets/sfx"
echo "ready"
