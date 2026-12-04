# Wedding sheet setup: personal invite links + RSVPs

The site reads guests from, and writes RSVPs to, the **"Wedding Invites"** Google Sheet through a small
Google Apps Script attached to it. No other server. You do this once; it takes about 15 minutes.

```
Guest opens  https://<your-project>.vercel.app/?g=priya-rahul
   → the site asks the script for row "priya-rahul" (only that row, never the list)
   → "Dear Priya & Rahul," on the doors, their names on the RSVP
   → RSVP → the script writes one row per invite in the RSVPs tab (changes update it)
```

---

## 1. Put the script in the sheet

1. Open the **Wedding Invites** sheet.
2. **Extensions → Apps Script**. A code editor opens in a new tab.
3. Delete everything in `Code.gs`, then paste the whole of [`apps-script/Code.gs`](../apps-script/Code.gs) from this repo.
4. Click **Save** (the disk icon). Name the project something like *Wedding RSVP*.
5. Go back to the sheet tab and **reload it**. A new menu **💍 Wedding** appears (it can take a few seconds).
6. **💍 Wedding → Set up sheet**. The first time, Google asks for permission:
   - *Authorization required* → **Continue** → pick your account
   - *Google hasn't verified this app* → **Advanced** → **Go to Wedding RSVP (unsafe)** → **Allow**.
     (It's "unverified" only because you wrote it yourself; it can only touch this one sheet.)
   - Run **Set up sheet** again if it stopped at the permission screen.

You now have three tabs:

### `Guests`: you edit this
| column | example | what to put |
|---|---|---|
| `code` | `priya-rahul` | Leave **blank**, then use *💍 Wedding → Generate missing codes*. Lowercase letters, numbers and `-` only. |
| `names` | `Priya, Rahul` | Names as you'd greet them, separated by commas. |
| `max_guests` | `2` | How many people can come on this invite. Blank = the number of names. |
| `note` | `Can't wait to dance with you!` | Optional personal line shown under "Dear Priya & Rahul,". |
| `link` | *(fills itself)* | The guest's personal link. **Don't type in this column.** |
| `whatsapp` | *(fills itself)* | A WhatsApp link with the message ready: open it, pick the chat, send. **Don't type here.** |

The `link` and `whatsapp` columns are formulas in their header cells (`E1`, `F1`). If you ever see
`#REF!` there, run *Set up sheet* again; it rewrites them.

### `RSVPs`: written by the script only (don't edit)
`code | names | attending (yes/no) | guest_count | dietary | message | first_submitted | last_updated | user_agent`

- One row per invite. If a guest changes their answer, **the same row is updated** and `last_updated` changes.
- People who RSVP **without a personal link** type their name; their row's code is `no-link:<their-name>`.
- To see the headcount: put `=SUMIF(C:C,"yes",D:D)` in any empty cell **of another tab**.

### `Settings`
| setting | value | meaning |
|---|---|---|
| `SITE_URL` | `https://<your-project>.vercel.app/` | Used to build the links. Keep the `/` at the end. |
| `RSVP_OPEN` | ☑ | Untick to close RSVPs; the site then shows a polite "RSVPs are closed" note. |
| `RSVP_DEADLINE` | *(blank)* | Optional date; RSVPs close at the end of that day. Blank = no deadline. |
| `OPEN_MAX_GUESTS` | `2` | For people without a personal link: the most guests they can bring, themselves included. |

---

## 2. Publish the script as a web app

1. In the Apps Script tab: **Deploy → New deployment**.
2. Click the gear ⚙ next to *Select type* → **Web app**.
3. Fill in:
   - *Description*: `RSVP v1`
   - *Execute as*: **Me**
   - *Who has access*: **Anyone** (not "Anyone with a Google account": guests aren't signed in)
4. **Deploy** → copy the **Web app URL**. It ends in **`/exec`**.
5. Check it: open `<that URL>?code=<a code from your Guests tab>` in a browser. You should see something like
   `{"ok":true,"code":"priya-rahul","names":["Priya","Rahul"],...}`.
   Open `<that URL>?code=nobody` → `{"ok":false,"error":"not_found",...}`.

### ⚠️ Changing the script later: keep the same URL
After editing `Code.gs`, **don't** click *New deployment*: that creates a **new URL**, and the site would keep
calling the old version. Instead:

**Deploy → Manage deployments → ✏️ (edit) → Version: *New version* → Deploy.** The URL stays the same.

---

## 3. Connect the site to it

The site reads the URL from `VITE_SHEET_API_URL`.

- **On your computer:** create a file named `.env.local` in the project folder:
  ```
  VITE_SHEET_API_URL=https://script.google.com/macros/s/AKfy…/exec
  ```
  Restart `npm run dev`. (`.env.local` is not committed.)
- **For the live site (Vercel):** Vercel project → **Settings → Environment Variables** → add
  `VITE_SHEET_API_URL` = the `/exec` URL (Production + Preview). Then **Deployments → ⋯ on the latest →
  Redeploy** (the value is baked in at build time). The URL isn't secret (it's in the site's code anyway).
- Set **`SITE_URL`** in the `Settings` tab to your Vercel address (e.g. `https://toshita-jainam.vercel.app/`),
  so the `link` / `whatsapp` columns point there.

Without the variable, `npm run dev` uses made-up test guests (mock mode), and a live build shows no names and
"RSVPs are closed".

---

## 4. Add guests and send links

1. In `Guests`, fill in `names` (and `max_guests` / `note` if you like) for each invite. Leave `code` blank.
2. **💍 Wedding → Generate missing codes**: `Priya, Rahul` → `priya-rahul` (a second "Priya, Rahul" gets `priya-rahul-2`).
3. Optional but recommended: **💍 Wedding → Make codes unguessable**, see *Privacy* below.
4. Send each guest their `link`, or click their `whatsapp` cell.

---

## Privacy

- The script only ever returns **the one row whose code was asked for**. There is no way to list or search guests.
- No emails or phone numbers are needed in the sheet.
- RSVPs over 5 KB are rejected; text is trimmed and capped (dietary 200, message 1000 characters).
- **Readable codes are guessable.** Someone could try `?g=priya-rahul` and see that invite's names and note
  (never anyone else's). If that matters, run **💍 Wedding → Make codes unguessable** *before sending links*:
  `priya-rahul` → `priya-rahul-k7x`. Links already sent with the old code stop working (existing RSVPs are moved
  to the new code). Running it again leaves codes that already have an ending alone.

---

## Testing with 2–3 real rows

1. Add rows, e.g. `Test One` (max 1), `Test Two, Test Three` (max 2). Generate codes.
2. Open each row's `link`. Check "Dear …," on the doors, then *Go directly to Save the Date* → scratch →
   "…and we'd love you there, …" → RSVP.
3. Accept with 2 guests → a row appears in `RSVPs`. Change the RSVP to decline → **the same row** updates.
4. Open the site with no `?g=` → RSVP asks for a name → a `no-link:…` row appears.
5. Untick `RSVP_OPEN` → reload a link → "RSVPs are closed". Tick it again.
6. Delete the test rows from `Guests` and `RSVPs` when you're done.

## Troubleshooting

| what you see | fix |
|---|---|
| No 💍 Wedding menu | Reload the sheet; check the script is saved. |
| Names don't appear on the site | Open `<exec URL>?code=<code>` directly. If it asks you to sign in, the deployment isn't *Anyone*. |
| Edited the script, nothing changed | Use *Manage deployments → Edit → New version* (see above). |
| "Couldn't send" on the RSVP | Check `RSVP_OPEN` is ticked, the deployment is *Anyone*, and the site has the right URL. |
| `link` column shows `#NAME?` | Run *Set up sheet* (it creates the `SITE_URL` named cell). |
