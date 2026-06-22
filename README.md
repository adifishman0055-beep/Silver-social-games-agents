# Meeting Agent

A small desktop agent. Every time you open it, it tells you today's meetings
from your Google Calendar and asks if you'd like to schedule a new one.

## One-time setup (you need to do this once)

Google requires every app that touches your calendar to be registered, so
there's a short setup step before this works.

1. Go to https://console.cloud.google.com/ and create a project (any name).
2. Go to **APIs & Services → Library**, search for **Google Calendar API**, click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**:
   - User type: External (or Internal if you have a Workspace account)
   - Fill in app name / your email, add yourself as a test user
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Desktop app**
   - Download the resulting JSON file
5. Rename the downloaded file to `credentials.json` and put it in this same
   folder as `meeting_agent.py`.

That's it — you only need to do this once.

## Running it

- **Linux**: double-click `Meeting Agent.desktop` (or run `./run_meeting_agent.sh`)
- **macOS**: double-click `run_meeting_agent.command` (or run `./run_meeting_agent.sh`)
- **Windows**: double-click `run_meeting_agent.bat`

The first time you run it, a browser window will open asking you to sign in
and grant calendar access. After that, it remembers you (via `token.json`)
and won't ask again.

Each time you open it, the agent will:
1. Print today's meetings
2. Ask `Would you like to schedule a meeting? (y/n)`
3. If yes, ask for title, date, time, duration, and attendees, then create
   the event on your calendar.

## Putting it on your desktop

Copy the launcher for your OS (`Meeting Agent.desktop`, `run_meeting_agent.command`,
or `run_meeting_agent.bat`) onto your Desktop, or create a shortcut to it.
The script always `cd`s into this project folder first, so the shortcut can
live anywhere.
