# Sanchari Chennai Travel Group

**TRAVEL WITH NATURE.** The web app for [@sanchari.chennai](https://instagram.com/sanchari.chennai): upcoming trips, registrations with a waitlist, trip accounts, trip feedback, a photo gallery and the Instagram feed.

Contact: [sanchari.chn@gmail.com](mailto:sanchari.chn@gmail.com)

## What's in it

| Who | What they get |
| --- | --- |
| Anyone | Home page, About & FAQ (`/faq`: who we are, how joining works, guidelines), trips (upcoming, on the trail, past), trip pages with the day-by-day plan, gallery, the feedback form of any trip that's taking feedback (no sign-in needed) |
| Members (Google sign-in) | Register for a trip, join the waitlist when it's full, see payment and gear-check status, cancel while nothing is paid, keep phone / emergency contact / blood group up to date, write notes about the group, propose and discuss next year's trips in `/planner`, answer `/help-us-test`, turn news emails off |
| Organiser (`ADMIN_EMAIL`) | `/admin`: create and edit trips and itineraries, set status, manage the roster (payment, gear check, remove), keep each trip's accounts (fees, refunds, expenses with receipt photos, organiser paybacks) and see every trip's accounts in `/admin/accounts`, members list, download the roster as CSV; set up, open and share each trip's feedback form, manage the trip WhatsApp invite, see scores and answers, pick quotes for the website, compare trips, and work through the suggestions board; email every member from `/admin/announcements` and read the `/help-us-test` answers on `/admin/feedback` |

`/admin` returns the 404 page to everyone who isn't ADMIN. The role is checked in middleware, again in the admin layout against the database, and again inside every organiser action and the CSV route.

### Rules the app follows

- **Seats go in order of registration.** The first `maxCapacity` registrations have seats; later ones are the waitlist, in order. Nothing extra is stored, so when someone cancels or is removed, the next person moves up on their own.
- **Statuses:** Draft (organisers only) → Open → Waitlist / Full → On the trail → Completed → Archived (hidden). Open and Waitlist take registrations; trips that have started don't.
- **Cancelling:** members can cancel their own registration until the trip starts, as long as no payment is recorded. After that, the organiser removes them.
- **Trip accounts** use the actual cost split: trip fees are advances, the real cost is the expenses, and each confirmed booking's share is weighted by its travellers' price bands (children pay proportionally less, under-5s nothing; per traveller when a trip has no prices). Everything is in whole paise and shares add up exactly (`src/lib/trip-ledger.ts`).
- Organisers collect into their own UPI, so every receipt or refund records **whose account** it went into, every expense records whose money paid it, and **paybacks** between organisers are recorded too. Each trip's **Accounts** tab shows the statement, each booking's refund due or amount to collect, each organiser's position (holding group money or out of pocket) with suggested paybacks, and the expenses with dates and private **receipt photos** (`/api/receipts/<id>`, organisers and that trip's travellers only).
- **Admin → Accounts** (`/admin/accounts`) totals a year's trips, shows who holds the money across them, flags missing receipts and unsettled trips, and exports every money movement as a CSV for Excel.
- Travellers see a **Trip money** section on the trip page: every expense, their share, what they paid and what's left. Other members' payments stay private.
- **Trip feedback** goes through each trip's form at `/trips/<id>/feedback`, which organisers open from the trip's Feedback tab (only for trips visible on the site) and share on WhatsApp. See [Trip feedback](#trip-feedback) below.
- **The estimated cost** on a trip is per person.
- **Trip types** (Meetup, One-day trip, Stay-back / multi-day, International, Trek) set who a trip is for, following the joining steps on `/faq#joining`. The trip page shows who can join; the site doesn't check eligibility, organisers do.
- **Registering needs the guidelines tick** (18 or over, agrees to the code of conduct). The time is saved on the registration and shown in the roster CSV.

## Trip feedback

Every form asks the same standard questions, so trips can be compared: overall stars; venue or stay, food, getting there, planning and value for money on an Excellent / Good / Needs improvement scale; "would you travel with Sanchari again?"; what they loved; "if you were leading Sanchari…"; and where to go next. Organisers add up to 12 extra questions per trip (stars, the three-step scale, pick one option, or a written answer), from scratch or from the ready-made family event, trek and ride sets.

- **Who can answer:** anyone with the link; signing in is optional. Answers can be anonymous, which stores no name, WhatsApp number or account.
- **One response each:** per Google account, or per phone for people not signed in (a random id in a cookie). Sending again replaces the earlier answers. Both are stored only as keyed hashes made with `NEXTAUTH_SECRET`.
- **Spam:** a hidden field, a minimum fill time, and at most 30 answers an hour from one internet address (stored hashed). Answers filled in very quickly or containing links are flagged for organisers.
- **Verified:** answers from someone with a seat on the trip (signed in, or with a WhatsApp number matching their profile phone) get a verified tag, and the scores can be filtered to verified answers only.
- **On the website:** an answer's "what I loved" appears on the trip page, the home page and the Feedback page only if its writer allowed quoting and an organiser picked it. Anonymous quotes say "A traveller".
- **Suggestions:** "if you were leading Sanchari" ideas and "where next" places go to `/admin/suggestions`, filed under a topic guessed from their words (organisers can change it), to be marked Planned, Done or Not now.
- **Hiding and deleting:** hidden answers stay listed but don't count anywhere; deleting an answer also deletes its suggestions. A trip with answers can't be deleted, only archived.

## 2027 calendar

- `/calendar` (linked from the menu and the profile page) shows Sanchari's 2027 calendar: Tamil Nadu Government public holidays (G.O.(Ms.) No.613), long weekends, days where one day of leave makes a long break, and the group's one-day trips on 26 Jan, 15 Aug and 2 Oct (`src/lib/calendar-2027.ts`).
- Every day also shows its Malayalam (Kollavarsham) date, the header names the Malayalam months and year, and Kerala Government holidays (G.O.(P) No.22/2026/GAD) are listed in Malayalam (`src/lib/malayalam-2027.ts`). Months start by the sankramam rule (before 3/5 of the daytime → that day). The data file also has each day's star (at sunrise in Thiruvananthapuram), which the design doesn't show. The tables were worked out with the Swiss Ephemeris (Lahiri) and checked against a published 2027 Malayalam calendar; for 2028 they need regenerating.
- Photos come from one Google Drive folder only: the home page's photo folder (`10_ngz_ChhvN1kP4xlguYpr4ttCwnzDw6`, or `GOOGLE_DRIVE_CALENDAR_FOLDER_ID` if set; shared with the service account). Photos in its subfolders show up as albums in the picker. Repeats and images under 900px on the short side are skipped (`src/lib/calendar-photos.ts`, cached for ten minutes). Each visitor gets 12 at random, can shuffle them, or press **Photo** under a month to choose any photo from the folder — so members can print their own. They can save any month as a 1080 × 2340 phone wallpaper or download the year as a 12-page PDF. On phones, **Wallpaper** opens the Share menu (Web Share API) so the image goes straight to Photos or "Set as wallpaper", then a sheet shows the remaining steps for iPhone or Android (`wallpaper-sheet.tsx`); a web page can't set the wallpaper itself. Pages are drawn in the browser with `html-to-image` and `jsPDF`; nothing runs on the server.
- The members' photos in `public/calendar/photos` are only a fallback for when that folder is unreachable or empty; to change them, replace the numbered JPEGs and update `CALENDAR_PHOTO_COUNT`. For 2028, add that year's holidays and trip days to a new data file.

## News emails and site testing

- **Announcements** (`/admin/announcements`) email every member who hasn't turned news emails off. Start from a template ("Help us test the new Sanchari site", the trip planner, a new trip) or a blank email; the button can link only to pages on the site.
- **Test first:** the organiser sends a `[Test]` copy of the exact version to themselves, then ticks a confirmation before sending to everyone.
- **Batches:** each press sends up to 50, to stay inside Vercel's function time limit. Every member is logged per campaign in the delivery log, so pressing again carries on where it stopped and nobody gets it twice. Unfinished sends can be picked up from the history on the same page.
- **Stopping them:** every email ends with a "Stop news emails" link (`/unsubscribe`, signed with `NEXTAUTH_SECRET`; the member presses a button, because mail scanners open links), and members can switch them off under News emails on their profile. Trip emails still arrive.
- **Help us test** (`/help-us-test`, sign-in needed) asks what members want to do on the site, where new trips should be announced, what a trip must show, what didn't work, and how easy the site is. One set of answers per member; organisers see the tallies on `/admin/feedback`.

## Stack

- Next.js 14 (App Router, Server Actions, TypeScript), Node 22
- Tailwind CSS, Framer Motion, shadcn/ui (Table, Dialog, Tabs); Archivo (variable width) for type
- Neon serverless Postgres + Prisma 6 (pooled `DATABASE_URL` for the app, direct `DIRECT_URL` for schema changes)
- NextAuth.js v4 with Google OAuth and JWT sessions
- Vercel; Google Drive API (gallery); Instagram API with Instagram Login (feed)

## Environment variables

Copy `.env.example` to `.env` for local work. On Vercel, add the same keys under **Project → Settings → Environment Variables** (Production, and Preview if you use preview deployments). Never commit `.env`.

| Key | What it is | Where it comes from |
| --- | --- | --- |
| `DATABASE_URL` | Pooled Postgres URL (host contains `-pooler`), ending `?sslmode=require&connect_timeout=15` | Neon → sanchariwebsite → `production` → **Connect**, pooling on |
| `DIRECT_URL` | Direct Postgres URL, same ending | Same dialog, pooling off |
| `NEXTAUTH_URL` | The site's URL, e.g. `https://sanchari.vercel.app` | Vercel → Domains |
| `NEXTAUTH_SECRET` | Random secret for signing sessions | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth client for "Sign in with Google" | Google Cloud, see below |
| `GOOGLE_PICKER_API_KEY`, `GOOGLE_CLOUD_PROJECT_NUMBER` | Optional: "From your Google Drive" in the calendar photo picker (hidden without them) | Google Cloud, see "Calendar photos from Google Drive" |
| `ADMIN_EMAIL` | The organiser account | `sanchari.chn@gmail.com` |
| `INSTAGRAM_HANDLE` | Shown in links | `sanchari.chennai` |
| `WHATSAPP_GROUP_URL` | Invite link for the "Join our WhatsApp group" button (hidden when empty) | `https://chat.whatsapp.com/…` |
| `INSTAGRAM_ACCESS_TOKEN` | Long-lived token for the feed (optional) | Meta app, see below |
| `GOOGLE_DRIVE_FOLDER_ID` | The gallery folder (optional) | The folder's URL: `drive.google.com/drive/folders/<this part>` |
| `GOOGLE_DRIVE_LANDING_FOLDER_ID` | Optional landing-carousel folder override | Defaults to the dedicated Sanchari landing folder; images must be at least 1 MB and 1600×900 |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | Sends trip emails, birthday wishes and announcements from the group's Gmail (optional; without them nothing is emailed) | Google Cloud OAuth client with the Gmail send scope, and a refresh token for sanchari.chn@gmail.com |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | The service account key file, pasted whole or base64-encoded (optional) | Google Cloud, see below |

The gallery and the Instagram feed are optional: without their variables, the site shows a link to Instagram instead.

## Setting it up

### 1. Database (Neon)

This folder is linked (`.neon`) to the Neon project **sanchariwebsite** (`holy-brook-41730869`) in the Sanchari organisation, branch `production`. `neon.ts` holds the empty config-as-code policy; `neon deploy` applies it.

There's no migration step to run by hand: **Vercel production builds run `prisma db push`** (see `scripts/db-sync.mjs`) before `next build`, so the first deploy creates the tables and later schema changes apply when they reach `main`. Preview builds never touch the schema. A change that would drop data stops the build instead of the data.

Locally: `npm run db:push`.

### 2. Google sign-in

In [Google Cloud console](https://console.cloud.google.com), signed in as sanchari.chn@gmail.com:

1. Create a project (for example `sanchari-web`).
2. **Google Auth Platform → Branding:** app name *Sanchari Chennai*, support email sanchari.chn@gmail.com, home page `https://<your-vercel-domain>`, privacy policy `https://<your-vercel-domain>/privacy`. **Publish app** stays greyed out until these links are filled in. Don't upload a logo: a logo means Google has to verify the app first.
3. **Audience:** External, then **Publish app** so any Google account can sign in. The app only asks for name, email and photo, so no verification is needed.
4. **Clients → Create client → Web application.** Authorised redirect URIs:
   - `https://<your-vercel-domain>/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google`
5. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` before closing the dialog: Google shows the secret only once. If it's lost, add a new secret to the client and update the variable.

### 3. Gallery (optional)

1. In the same Google Cloud project, enable the **Google Drive API**.
2. **IAM & Admin → Service accounts → Create** (for example `sanchari-gallery`), no roles needed. Then **Keys → Add key → JSON**, and paste the downloaded file's contents into `GOOGLE_SERVICE_ACCOUNT_JSON`.
3. In Drive, make a folder for the gallery and **share it with the service account's email as Viewer**. Each subfolder becomes an album named after the folder; photos directly in the folder show as "Latest".
4. Put the folder's ID in `GOOGLE_DRIVE_FOLDER_ID`.

### 4. Instagram feed (optional)

The feed uses the Instagram API with Instagram Login, so @sanchari.chennai must be a professional (Business or Creator) account.

1. At [developers.facebook.com](https://developers.facebook.com), create an app with the **Instagram** product, and add the account under **API setup with Instagram login**.
2. Generate a token for @sanchari.chennai and put it in `INSTAGRAM_ACCESS_TOKEN`.
3. Long-lived tokens last about 60 days. When the feed shows the plain "Open @sanchari.chennai" card instead of posts, generate a new token and update the variable.

### 5. WhatsApp trip groups

The trip-group workflow does not require a WhatsApp Business account. An organiser creates the group in WhatsApp using the trip title and pastes its `https://chat.whatsapp.com/...` invite link in the trip workspace. The app can email that link to the approved and waitlisted audience through the configured Gmail account. It also prepares one-click WhatsApp chats for members who opted in; the organiser reviews each message and presses Send in WhatsApp.

### 6. Vercel

1. Import `sancharichn/sanchari` as a new project (framework: Next.js; the build command comes from `package.json`).
2. Add the environment variables above, then deploy.
3. Set `NEXTAUTH_URL` to the production URL and add that URL's callback to the Google OAuth client.
4. Functions run in **Cleveland (`cle1`)**, set in `vercel.json`, because the Neon project is in AWS us-east-2 (Ohio) and each page makes several database round trips. If the database ever moves, change the region to match.

Sign in once as sanchari.chn@gmail.com: that account becomes ADMIN on first sign-in, and the **Organiser** link appears in the header.

## Development

```bash
npm install
cp .env.example .env   # fill in the values
npm run db:push        # create the tables in your database
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate the Prisma client, sync the schema (Vercel production only), build |
| `npm run typecheck` | Type-check |
| `npm run lint` | Lint |
| `npm test` | Unit tests (trip accounts and cost sharing, expense splitting, waitlist order, dates and rupees, CSV, gallery URL signing, feedback checks and scoring) |

## Calendar photos from Google Drive

The calendar's photo picker can open each person's own Google Drive (Google's file picker, `drive.file`
scope: the site can read only the photos they pick, nothing else, and keeps nothing). To turn it on, in the
same Google Cloud project as Sign in with Google:

1. **APIs & Services → Library**: enable **Google Picker API** and **Google Drive API**.
2. **Credentials → Create credentials → API key**. Restrict it to **HTTP referrers**
   `https://sancharichennai.vercel.app/*` (and your own domain), and to the Picker API. Put it in `GOOGLE_PICKER_API_KEY`.
3. On the **Sign in with Google** OAuth client, add `https://sancharichennai.vercel.app` under
   **Authorised JavaScript origins**.
4. **OAuth consent screen → Data access**: add the scope `…/auth/drive.file` (non-sensitive; no Google review).
5. Copy the **project number** (Cloud console home, "Project info") into `GOOGLE_CLOUD_PROJECT_NUMBER`.
