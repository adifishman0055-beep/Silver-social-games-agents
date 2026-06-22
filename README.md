# Meeting Agent

A small desktop agent for Mac. Every time you open it, it tells you today's
meetings from your Outlook/Microsoft 365 calendar and asks if you'd like to
schedule a new one.

## One-time setup: register the app with Microsoft (do this once)

Microsoft requires every app that touches your calendar to be registered in
Azure (called "Entra ID"). This takes about 5 minutes. You only do it once.

1. **Go to the registration page.**
   Open https://portal.azure.com in your browser and sign in with the
   Microsoft account whose calendar you want to use (your normal Outlook/
   Microsoft 365 login).

2. **Open App registrations.**
   In the search bar at the top of the page, type `App registrations` and
   click it in the results.

3. **Create a new registration.**
   Click **+ New registration** (top left).
   - **Name**: type anything, e.g. `Meeting Agent`
   - **Supported account types**: choose
     "Accounts in any organizational directory and personal Microsoft accounts"
     (this covers both work and personal Outlook accounts)
   - **Redirect URI**: choose platform **Public client/native (mobile & desktop)**
     and enter: `http://localhost`
   - Click **Register**

4. **Copy your IDs.**
   You'll land on the app's "Overview" page. Copy these two values — you'll
   need them in step 6:
   - **Application (client) ID**
   - **Directory (tenant) ID**

5. **Add calendar permissions.**
   In the left sidebar, click **API permissions** → **+ Add a permission** →
   **Microsoft Graph** → **Delegated permissions**. Search for and check:
   - `Calendars.ReadWrite`
   - `User.Read`
   Click **Add permissions**. (No admin consent button needed for personal use —
   you'll just approve it yourself the first time you run the app.)

6. **Confirm it allows public client flows.**
   In the left sidebar, click **Authentication**. Scroll to "Advanced settings"
   and make sure **"Allow public client flows"** is set to **Yes**. Click **Save**.

7. **Create the config file.**
   In this project folder, create a file named `config.json` with this content,
   replacing the placeholders with the values you copied in step 4:

   ```json
   {
     "client_id": "PASTE_APPLICATION_CLIENT_ID_HERE",
     "tenant_id": "PASTE_DIRECTORY_TENANT_ID_HERE"
   }
   ```

That's it — registration is done, and you won't need to touch the Azure
portal again.

## Running it (Mac)

Double-click `run_meeting_agent.command` (you may need to right-click → Open
the first time, since it's an unsigned script — macOS will ask you to confirm
once).

The first time you run it, a browser window will open asking you to sign in
and approve calendar access. After that, it remembers you (via
`token_cache.json`) and won't ask again.

Each time you open it, the agent will:
1. Print today's meetings
2. Ask `Would you like to schedule a meeting? (y/n)`
3. If yes, ask for title, date, time, duration, and attendees, then create
   the event on your calendar.

## Putting it on your Mac desktop

Drag `run_meeting_agent.command` onto your Desktop (or make an alias of it:
right-click → Make Alias, then drag the alias to the Desktop). Double-clicking
it always works no matter where the alias lives, since the script `cd`s into
this project folder first.
