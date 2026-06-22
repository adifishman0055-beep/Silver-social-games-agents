#!/usr/bin/env bash
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if [ ! -d "venv" ]; then
    python3 -m venv venv
    ./venv/bin/pip install -q -r requirements.txt
fi

./venv/bin/python meeting_agent.py
read -p "Press Enter to close..."
