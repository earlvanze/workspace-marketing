#!/bin/bash
# Daily iCal feed generation
LOG_FILE="/home/umbrel/.openclaw/workspace-marketing/logs/ical-cron.log"
mkdir -p "$(dirname "$LOG_FILE")"
echo "=== iCal Generation: $(date) ===" >> "$LOG_FILE"
python3 /home/umbrel/.openclaw/workspace-marketing/generate_ical.py >> "$LOG_FILE" 2>&1
echo "Done: $(date)" >> "$LOG_FILE"
