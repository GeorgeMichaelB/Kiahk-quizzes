# Kiahk Quizzes · مسابقات كيهك

Built with **React** (Vite) and a small **Node.js / Express** server.

A colourful, phone-first, Christmas-style quiz website (soft 3D clay look on a mint background) for the four weeks of Kiahk, built like Google Forms.

- **Home screen:** a snowy winding road with four stops (Week 1–4) leading up to a glowing Star of Bethlehem. Closed weeks are grey and locked.
- **Students:** open an enabled week, type their **name** and choose their **class** (both required), answer page by page, then see their **mark and the correct answers**.
- **Admin** (the ⚙ button at the top right of the home screen): sign in, open or close each week, build each week's quiz, manage class names, see responses, export to **Excel / CSV**, and download backups.

## Admin account

| | |
|---|---|
| Username | `abaa.family` |
| Password | `aba2×kiahk` (because `×` is hard to type on phones, `aba2xkiahk` with a normal **x** also works) |

To change them, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` on the server. Only that exact password then works.

## Quiz builder (like Google Forms)

- Quiz title and description.
- **Info section** (always first): the Name field and the Class drop-down. Class names are added here, or in the *Classes* tab, and are shared by all four weeks.
- **Sections:** each one is a separate page for students and can have a title, a description and a picture.
- **Questions:** Multiple choice or True / False, an optional picture, points, and a *Required* switch. Click the circle next to an option (or the True/False button) to **mark the correct answer**. The builder warns you about questions with no correct answer marked.
- **Picture blocks:** a picture with an optional caption, anywhere in a section.
- **Text blocks (¶ Text):** formatted text anywhere in a section — **bold**, *italic*, underline, strikethrough, bullet and numbered lists, left / centre / right alignment, four text sizes, six colours and four highlight colours, plus a box style (Plain, 📜 Verse, 🎄 Green, 🎅 Red, ❄ Blue). Pasted text comes in as plain text, and the server keeps only this safe formatting.
- Move up or down, duplicate, delete. Everything **saves automatically**.
- **Preview** opens the week as a student sees it, even while it's closed. Submitting doesn't work while the week is closed.

## How the data is kept safe

On **Vercel** everything is kept in a Postgres database (see *Putting it online*). There, the database itself refuses to change or delete submitted answers and pictures, so not even a bug can erase them. The same 30 daily backups are kept in the database.

On your own computer or server, all data lives in the `data/` folder (or wherever `DATA_DIR` points):

| File | What it holds |
|---|---|
| `responses.jsonl` | Every submitted quiz. **Append-only:** the website has no way to edit or delete a response. |
| `content.json` | Quizzes, open/closed switches and class names. Written atomically, so a crash can't leave a half-written file. |
| `uploads/` | Pictures uploaded by the admin (never deleted by the app). |
| `backups/YYYY-MM-DD.json` | **One full backup per day** (quizzes + classes + every response), refreshed every hour. The **last 30 days** are kept. |

From the *Backups* tab the admin can download any day as Excel or as a full backup file. The admin can also **restore the quizzes** from a given day; responses are never touched by a restore, and the current quizzes are saved first, so a restore can be undone.

> ⚠ Backups sit on the same server disk as the data. Download the latest full backup about once a week and keep it somewhere else too, for example Google Drive.

Other protections: correct answers are never sent to students' browsers (grading happens on the server), sign-in attempts are rate-limited, the admin session is a signed HttpOnly cookie, pictures are checked to be real images, and exported spreadsheet cells can't run formulas.

## Run it on your computer

You need **Node.js 22 (LTS)**. Download it from https://nodejs.org and install it with the default options. Any version from 20.19 up works.

Then open a terminal in the project folder: on Windows, open the folder, click the address bar, type `cmd` and press Enter. Run:

```bash
npm install      # only the first time (and after pulling new changes)
npm run dev      # start the app while you work on it
```

Open **http://localhost:3000** in your browser. The admin page is **http://localhost:3000/admin**.
In dev mode, saving a file in `src/` updates the page instantly. Press `Ctrl + C` in the terminal to stop.

To run the finished version (what a real server runs):

```bash
npm start        # builds the React app, then serves it on http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development mode: React with instant reload, and the server, on one port |
| `npm run build` | Builds the React app into `dist/` |
| `npm start` | Builds, then runs the real site from `dist/` |

### Project layout

```
server.js            runs the app as a normal Node.js server (npm run dev / npm start)
api/index.js         runs the same API as a Vercel function
lib/app.js           the API: quizzes, grading, admin sign-in, uploads, exports, backups
lib/storage/         where data is kept: files (file.js) or a Postgres database (postgres.js)
lib/                 backups, sign-in, Excel/CSV export, link preview
src/                 the React app
  pages/Home.jsx       the road to the star (home screen)
  pages/Quiz.jsx       welcome → questions → result
  pages/admin/         sign-in, weeks, classes, responses, backups, quiz builder
  components/          clay Christmas art, the road map, snow, icons
  styles/              the CSS
public/              favicon, WhatsApp preview picture
data/                created automatically: quizzes, responses, pictures, backups (never commit it)
```

### Settings (environment variables, all optional)

| Variable | Default |
|---|---|
| `PORT` | `3000` |
| `DATA_DIR` | `./data` |
| `DATABASE_URL` (or `POSTGRES_URL`) | none. When set, data is kept in this Postgres database instead of `DATA_DIR`. |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | see above |
| `BACKUP_TIMEZONE` | `Africa/Cairo` (decides when a new day's backup starts) |
| `PUBLIC_URL` | worked out from each request (the site's address, e.g. `https://kiahk.example.com`, used in link previews) |

## Putting it online

### Free: Vercel + a free Neon database (recommended)

Vercel shows the pages and runs the API as a function. The data goes into a free Neon Postgres database, because Vercel has no disk that keeps files.

1. Import this GitHub repo in Vercel (Add New → Project). The settings come from `vercel.json`, so don't change anything. Click **Deploy**.
2. In the project open **Storage** → **Create Database** → **Neon** (Serverless Postgres) → the free plan. Choose the region **Frankfurt (eu-central-1)**, the one closest to the Vercel functions (`fra1`). Connect it to the project for **all environments**.
3. Open **Deployments**, click **⋯** on the latest one, then **Redeploy**, so the app picks up the database address.
4. Open `https://<your-project>.vercel.app/admin` and sign in. The tables are created automatically the first time.

Free-tier limits are far more than a church class needs (Neon: 0.5 GB). The first visit after a quiet period can take a second or two while the database wakes up.
Until the database is connected, the site shows: "The database is not connected yet…".

**Check it:** open `https://<your-project>.vercel.app/api/health`. `"ok": true` with `"storage": "postgres"` means everything works. Otherwise it says what is wrong (no secrets are shown). The database address is read from `DATABASE_URL` or `POSTGRES_URL`, or from any `…_URL` variable holding a `postgres://` address, so a custom prefix chosen while connecting the database also works.

### Your own computer or a server with a disk

With no `DATABASE_URL`, the app keeps its data in files. That needs a host that runs Node.js **and keeps files**:

- **Render:** a *Web Service* with build command `npm install && npm run build`, start command `node server.js`, a **Disk** mounted at `/var/data` and `DATA_DIR=/var/data` (paid plan).
- **Railway:** the same build and start commands, a **Volume** mounted at `/data`, and `DATA_DIR=/data`.
- **Your own server / VPS:** `npm install && npm start` behind nginx with HTTPS, run with `pm2` or systemd.

GitHub Pages and Netlify only serve plain files, so the app can't work there.

## Sharing the link on WhatsApp

When the link is sent on WhatsApp, Facebook or Telegram, it shows a preview with a Christmas picture (`public/og-image.jpg`), the title, and the verse «أَنَّهُ وُلِدَ لَكُمُ الْيَوْمَ فِي مَدِينَةِ دَاوُدَ مُخَلِّصٌ هُوَ الْمَسِيحُ الرَّبُّ» (لوقا 2: 11).
A link to an open week (for example `/week/2`) shows that week's quiz title.

- The preview only appears for a link that is **online with HTTPS**. WhatsApp cannot see `localhost` or a `192.168.x.x` address on your Wi-Fi.
- WhatsApp remembers a preview for a while. If you change the picture, raise `IMAGE_VERSION` in `lib/link-preview.js` so it is fetched again.
- On Vercel the preview is written into the page while building, using the project's production address. To use your own domain, set `PUBLIC_URL` in Vercel → Settings → Environment Variables and redeploy.
