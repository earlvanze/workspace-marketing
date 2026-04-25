#!/usr/bin/env python3
"""Daily calendar update - regenerates calendar with RDN + ISN events"""
import subprocess
import sys
from datetime import datetime

LOG_FILE = "/home/umbrel/.openclaw/workspace-marketing/logs/rdn_calendar_cron.log"

def log(msg):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{timestamp}] {msg}"
    print(line)
    with open(LOG_FILE, "a") as f:
        f.write(line + "\n")

def main():
    log("=== Daily Calendar Update Started ===")
    try:
        result = subprocess.run(
            [sys.executable, "/home/digit/Dropbox/Projects/aops-studio/scripts/generate_calendar_v2.py"],
            capture_output=True, text=True, timeout=120
        )
        log(result.stdout)
        if result.stderr:
            log(f"STDERR: {result.stderr}")
        if result.returncode == 0:
            log("Calendar generation successful")
            # Deploy
            deploy = subprocess.run(
                [sys.executable, "/home/digit/Dropbox/Projects/aops-studio/scripts/deploy_hostinger (umbrel's conflicted copy 2026-04-04).py"],
                capture_output=True, text=True, timeout=180
            )
            log(deploy.stdout)
            log("=== Update Complete ===")
        else:
            log(f"Generation failed with code {result.returncode}")
    except Exception as e:
        log(f"Error: {e}")

if __name__ == "__main__":
    main()
