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
- Move up or down, duplicate, delete. Everything **saves automatically**.
- **Preview** opens the week as a student sees it, even while it's closed. Submitting doesn't work while the week is closed.

## How the data is kept safe

All data lives in the `data/` folder (or wherever `DATA_DIR` points):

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
server.js            the Node.js server (API, admin sign-in, uploads, exports)
lib/                 storage, backups, sign-in, Excel/CSV export
src/                 the React app
  pages/Home.jsx       the road to the star (home screen)
  pages/Quiz.jsx       welcome → questions → result
  pages/admin/         sign-in, weeks, classes, responses, backups, quiz builder
  components/          clay Christmas art, the road map, snow, icons
  styles/              the CSS
public/              favicon
data/                created automatically: quizzes, responses, pictures, backups (never commit it)
```

### Settings (environment variables, all optional)

| Variable | Default |
|---|---|
| `PORT` | `3000` |
| `DATA_DIR` | `./data` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | see above |
| `BACKUP_TIMEZONE` | `Africa/Cairo` (decides when a new day's backup starts) |
| `PUBLIC_URL` | worked out from each request (the site's address, e.g. `https://kiahk.example.com`, used in link previews) |

## Putting it online

This app has a server part (it saves answers, signs in the admin and keeps backups), so it **cannot** run on GitHub Pages, Netlify or Vercel: those only serve plain files (Vercel also has no disk that keeps files). On Vercel you will see the pages and the WhatsApp preview, but the weeks will not load, the admin cannot sign in and answers cannot be saved.
Use a host that runs Node.js **and has a persistent disk**. Without the disk, the answers would be wiped whenever the server restarts.

- **Render:** create a *Web Service* from this repo. Build command `npm install && npm run build`, start command `node server.js`. Add a **Disk** (for example 1 GB) mounted at `/var/data` and set `DATA_DIR=/var/data`. Free Render services have no disk, so this needs a paid plan.
- **Railway:** deploy from GitHub with the same build and start commands, add a **Volume** mounted at `/data`, and set `DATA_DIR=/data`.
- **Your own server / VPS:** `npm install && npm start` behind nginx with HTTPS, run with `pm2` or systemd.

## Sharing the link on WhatsApp

When the link is sent on WhatsApp, Facebook or Telegram, it shows a preview with a Christmas picture (`public/og-image.jpg`), the title, and the verse «أَنَّهُ وُلِدَ لَكُمُ الْيَوْمَ فِي مَدِينَةِ دَاوُدَ مُخَلِّصٌ هُوَ الْمَسِيحُ الرَّبُّ» (لوقا 2: 11).
A link to an open week (for example `/week/2`) shows that week's quiz title.

- The preview only appears for a link that is **online with HTTPS**. WhatsApp cannot see `localhost` or a `192.168.x.x` address on your Wi-Fi.
- WhatsApp remembers a preview for a while. If you change the picture, raise `IMAGE_VERSION` in `lib/link-preview.js` so it is fetched again.
- On Vercel the preview is written into the page while building, using the project's production address. To use your own domain, set `PUBLIC_URL` in Vercel → Settings → Environment Variables and redeploy.
