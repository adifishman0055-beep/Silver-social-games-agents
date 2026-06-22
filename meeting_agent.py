#!/usr/bin/env python3
"""Desktop meeting agent: shows today's meetings and offers to schedule a new one."""

import datetime
import os
import sys

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/calendar"]
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CREDENTIALS_FILE = os.path.join(BASE_DIR, "credentials.json")
TOKEN_FILE = os.path.join(BASE_DIR, "token.json")


def get_calendar_service():
    creds = None
    if os.path.exists(TOKEN_FILE):
        creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not os.path.exists(CREDENTIALS_FILE):
                print(f"Missing {CREDENTIALS_FILE}.")
                print("See README.md for how to download it from Google Cloud Console.")
                sys.exit(1)
            flow = InstalledAppFlow.from_client_secrets_file(CREDENTIALS_FILE, SCOPES)
            creds = flow.run_local_server(port=0)
        with open(TOKEN_FILE, "w") as token:
            token.write(creds.to_json())
    return build("calendar", "v3", credentials=creds)


def format_time(iso_str):
    dt = datetime.datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
    return dt.astimezone().strftime("%I:%M %p").lstrip("0")


def show_todays_meetings(service):
    now = datetime.datetime.now(datetime.timezone.utc)
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + datetime.timedelta(days=1)

    events_result = service.events().list(
        calendarId="primary",
        timeMin=start_of_day.isoformat(),
        timeMax=end_of_day.isoformat(),
        singleEvents=True,
        orderBy="startTime",
    ).execute()
    events = events_result.get("items", [])

    print(f"\n📅 Today's meetings ({datetime.date.today().strftime('%A, %B %d')}):\n")
    if not events:
        print("  You have no meetings today.\n")
        return

    for event in events:
        start = event["start"].get("dateTime", event["start"].get("date"))
        title = event.get("summary", "(no title)")
        if "T" in start:
            print(f"  {format_time(start)}  -  {title}")
        else:
            print(f"  All day   -  {title}")
    print()


def prompt_new_meeting(service):
    answer = input("Would you like to schedule a meeting? (y/n): ").strip().lower()
    if answer not in ("y", "yes"):
        print("Okay, no meeting scheduled. See you next time!")
        return

    title = input("Meeting title: ").strip()
    date_str = input("Date (YYYY-MM-DD, blank = today): ").strip()
    time_str = input("Start time (HH:MM, 24h): ").strip()
    duration_str = input("Duration in minutes (default 30): ").strip()
    attendees_str = input("Attendee emails (comma-separated, optional): ").strip()

    date_str = date_str or datetime.date.today().isoformat()
    duration = int(duration_str) if duration_str else 30

    start_dt = datetime.datetime.fromisoformat(f"{date_str}T{time_str}:00")
    end_dt = start_dt + datetime.timedelta(minutes=duration)

    event = {
        "summary": title,
        "start": {"dateTime": start_dt.isoformat(), "timeZone": "local"},
        "end": {"dateTime": end_dt.isoformat(), "timeZone": "local"},
    }
    if attendees_str:
        event["attendees"] = [{"email": e.strip()} for e in attendees_str.split(",")]

    local_tz = datetime.datetime.now().astimezone().tzinfo
    event["start"]["timeZone"] = str(local_tz)
    event["end"]["timeZone"] = str(local_tz)

    created = service.events().insert(calendarId="primary", body=event).execute()
    print(f"\n✅ Meeting scheduled: {created.get('htmlLink')}\n")


def main():
    service = get_calendar_service()
    show_todays_meetings(service)
    prompt_new_meeting(service)


if __name__ == "__main__":
    main()
