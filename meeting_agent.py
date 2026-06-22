#!/usr/bin/env python3
"""Desktop meeting agent: shows today's meetings (via Microsoft Graph) and offers to schedule a new one."""

import datetime
import json
import os
import sys

import msal
import requests

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_FILE = os.path.join(BASE_DIR, "config.json")
TOKEN_CACHE_FILE = os.path.join(BASE_DIR, "token_cache.json")
SCOPES = ["Calendars.ReadWrite", "User.Read"]
GRAPH_BASE = "https://graph.microsoft.com/v1.0"


def load_config():
    if not os.path.exists(CONFIG_FILE):
        print(f"Missing {CONFIG_FILE}.")
        print("See README.md for how to register the Azure app and create this file.")
        sys.exit(1)
    with open(CONFIG_FILE) as f:
        return json.load(f)


def get_access_token():
    config = load_config()

    cache = msal.SerializableTokenCache()
    if os.path.exists(TOKEN_CACHE_FILE):
        cache.deserialize(open(TOKEN_CACHE_FILE, "r").read())

    app = msal.PublicClientApplication(
        client_id=config["client_id"],
        authority=f"https://login.microsoftonline.com/{config['tenant_id']}",
        token_cache=cache,
    )

    accounts = app.get_accounts()
    result = None
    if accounts:
        result = app.acquire_token_silent(SCOPES, account=accounts[0])

    if not result:
        result = app.acquire_token_interactive(scopes=SCOPES)

    if cache.has_state_changed:
        with open(TOKEN_CACHE_FILE, "w") as f:
            f.write(cache.serialize())

    if "access_token" not in result:
        print("Sign-in failed:", result.get("error_description", result))
        sys.exit(1)

    return result["access_token"]


def graph_get(token, path, params=None):
    resp = requests.get(
        f"{GRAPH_BASE}{path}",
        headers={"Authorization": f"Bearer {token}"},
        params=params or {},
    )
    resp.raise_for_status()
    return resp.json()


def graph_post(token, path, body):
    resp = requests.post(
        f"{GRAPH_BASE}{path}",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json=body,
    )
    resp.raise_for_status()
    return resp.json()


def format_time(iso_str):
    dt = datetime.datetime.fromisoformat(iso_str)
    return dt.strftime("%I:%M %p").lstrip("0")


def show_todays_meetings(token):
    local_tz = datetime.datetime.now().astimezone().tzinfo
    today = datetime.date.today()
    start = datetime.datetime.combine(today, datetime.time.min, tzinfo=local_tz)
    end = start + datetime.timedelta(days=1)

    data = graph_get(
        token,
        "/me/calendarView",
        params={
            "startDateTime": start.isoformat(),
            "endDateTime": end.isoformat(),
            "$orderby": "start/dateTime",
        },
    )
    events = data.get("value", [])

    print(f"\n📅 Today's meetings ({today.strftime('%A, %B %d')}):\n")
    if not events:
        print("  You have no meetings today.\n")
        return

    for event in events:
        title = event.get("subject", "(no title)")
        start_str = event["start"]["dateTime"]
        is_all_day = event.get("isAllDay", False)
        if is_all_day:
            print(f"  All day   -  {title}")
        else:
            print(f"  {format_time(start_str)}  -  {title}")
    print()


def prompt_new_meeting(token):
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

    local_tz_name = datetime.datetime.now().astimezone().tzname()
    start_dt = datetime.datetime.fromisoformat(f"{date_str}T{time_str}:00")
    end_dt = start_dt + datetime.timedelta(minutes=duration)

    event = {
        "subject": title,
        "start": {"dateTime": start_dt.isoformat(), "timeZone": local_tz_name},
        "end": {"dateTime": end_dt.isoformat(), "timeZone": local_tz_name},
    }
    if attendees_str:
        event["attendees"] = [
            {"emailAddress": {"address": e.strip()}, "type": "required"}
            for e in attendees_str.split(",")
        ]

    created = graph_post(token, "/me/events", event)
    print(f"\n✅ Meeting scheduled: {created.get('webLink')}\n")


def main():
    token = get_access_token()
    show_todays_meetings(token)
    prompt_new_meeting(token)


if __name__ == "__main__":
    main()
