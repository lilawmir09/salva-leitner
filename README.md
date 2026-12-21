<p align="center"><img src="assets/salva-leitner-logo.png" alt="Salva Leitner" width="360"></p>

# Salva Leitner

A single-file, Persian-first vocabulary app built on the classic Leitner
spaced-repetition mechanism: type an English word and its Persian meaning,
phonetic, part of speech and an example sentence fill in automatically.
No build step, no account, no server — open `index.html` and study.
Your data stays in your own browser (`localStorage`).

## Features

- **Smart suggestions while typing** — start typing (e.g. `soci`) and
  likely words appear below the input with short Persian meanings
  (Datamuse, frequency-ranked); tap one (or arrow keys + Enter) and
  its meaning plus smart example sentences with Persian translations
  fill in automatically below.
- **Auto-meaning while typing** — Persian meaning with alternative-meaning
  chips, phonetic transcription, part of speech and an example sentence,
  fetched automatically from several layered sources all raced
  immediately in parallel (Google Translate `dict-chrome-ex` / `gtx` /
  `dict-chrome` / `dt` / `ia` / `at` — verified reachable on direct
  Iranian connection and on VPN exits — a CORS-proxy route, MyMemory
  with Persian-script validation, and dictionaryapi.dev
  definitions as last resort) so a rate-limited endpoint never leaves
  «معنی پیدا نشد». Successful meanings are cached in localStorage.
  Persian input reverse-translates.
- **Leitner mechanism** (see below).
- **Word states** — نیاز به یادآوری (needs reminder) → حافظه کوتاه مدت
  (short-term) → حافظه بلند مدت (long-term) → یادگرفته شده ✓ (learned),
  shown as 2×2 state cards with bar icons.
- **Review quiz** — word card with US/UK pronunciation
  and a 4-option multiple-choice meaning quiz («معنی این عبارت چیست؟»),
  «مثال» / «معنی» buttons opening the word panel, green split
  «معنی کاملا یادم هست», then «یادم هست / یادم نیست» judging.
- **Word panel** — slides in from the left with tabs
  معنی | دیکشنری | مثال | یادداشت, فارسی/English meaning toggle, and
  dictionary source pills (Cambridge | Collins | en2fa | Longman).
- **Pronunciation** — text-to-speech, optional auto-pronounce on card
  display, American/British accent setting.
- **Word list** — search, sort by learning state or alphabetically,
  edit/delete/review-now per word.
- **Stats** — daily reviews, learning streak (زنجیره), state distribution,
  last-7-days chart.
- **Everything comes with the word (no separate dictionary section)** —
  when a word is added, its Persian meaning, phonetic, part of speech,
  example sentences with translations, synonyms/antonyms, a picture of
  the word (Wikipedia/Wikimedia Commons, Openverse CC fallback, with
  credit line), four movie clips and audio examples are fetched automatically and stored on the
  word record itself, so the word panel tabs (معنی | دیکشنری | مثال |
  یادداشت) show everything instantly.
  Rich entry: Persian meanings, phonetic,
  American/British audio pronunciation, English definitions with example
  sentences translated to Persian, synonyms/antonyms (clickable), links to
  Cambridge/Longman/Collins/Google Translate. The **مثال (examples) feed**
  shows **four movie/series clip cards** from Clip.Cafe (direct MP4
  playback in-app, poster, title, subtitle line with the word highlighted,
  previous/next buttons) plus **audio example cards**
  (Tatoeba sentences with native audio, target word highlighted,
  Persian translation) that play anywhere.
- **Word notes** — a personal note per word.
- Flat design in SALVA colors, meaning-language setting,
  daily-goal setting, auto-pronounce and US/UK accent.
- **Bulk add**, duplicate warning, gentle warning after 10 new words a day.
- **Backup/restore** as JSON. RTL Persian UI, embedded Vazirmatn font (subsetted woff2),
  works offline after first load (meaning lookup needs internet).

## How the mechanism works

Every new word is reviewed on **days 1, 2, 4, 8 and 16**:

| Review | Day | State |
|---|---|---|
| 1st | 1 | نیازمند یادآوری |
| 2nd | 2 | حافظهٔ کوتاه‌مدت |
| 3rd | 4 | حافظهٔ کوتاه‌مدت |
| 4th | 8 | حافظهٔ بلندمدت |
| 5th | 16 | حافظهٔ بلندمدت |
| after that | every 16 days | آموخته‌شده ✓ |

- Answer **correctly** and the word moves to the next review day.
- Answer **wrongly at any stage — even on day 16 — and the whole cycle
  restarts** from day 1: 1, 2, 4, 8, 16 again.
- A learned word never leaves the cycle; it returns every 16 days so it
  stays in long-term memory.
- Each day's queue is everything due, most overdue and weakest first.

## Usage

1. Open `index.html` in any modern browser (or serve the folder statically,
   e.g. GitHub Pages).
2. Add words in «افزودن واژه» — meaning fills itself; pick the best meaning
   chip and save. Recommended: at most ~10 new words a day.
3. Review daily with «شروع مرور عبارات»: recall the meaning, check it,
   then honestly tap «یادم هست» or «یادم نیست».

## Development

The scheduling core (`LeitnerCore`) is a dependency-free script block inside
`index.html`, deliberately separated from the UI so it can be unit-tested:

```bash
node tests/mechanism.test.js  # 52 tests
```

Tests cover the full 1/2/4/8/16 cycle, the learned 16-day loop, wrong-answer
restart from every stage, due-queue ordering, state counts and v1→v2 data
migration.

## بخش فارسی

لایتنر یک برنامهٔ تک‌فایلی برای یادگیری واژگان انگلیسی است. لغت را تایپ
می‌کنی و معنی فارسی، تلفظ و جملهٔ مثال خودش پر می‌شود. هر واژه در روزهای
۱، ۲، ۴، ۸ و ۱۶ مرور می‌شود؛ اگر همه را درست جواب بدهی «آموخته‌شده»
می‌شود و بعد از آن هر ۱۶ روز یک بار مرور می‌شود. اگر در هر مرحله‌ای
اشتباه جواب بدهی، چرخه از اول شروع می‌شود. داده‌ها فقط در مرورگر خودت
ذخیره می‌شود و نیازی به حساب کاربری نیست. کافی است فایل `index.html`
را باز کنی. برای هر لغت، معنی و تلفظ و مثال و عکس و کلیپ فیلم هم خودش
می‌آید. نسخه اندروید و فایل آماده استفاده در بخش Releases منتشر می‌شود.
ربات تلگرام یادآوری روزانه هم دارد؛ هر کاربر ربات خودش را می‌سازد و
توکنش فقط روی دستگاه خودش می‌ماند.

## License

MIT — see [LICENSE](LICENSE).


## Movie clips source

Clips come from [Clip.Cafe](https://clip.cafe): the MP4, poster and
caption files load directly from clip.cafe, so no YouTube is involved.
Clip.Cafe's search endpoint sends no CORS header, so when the app runs
from a local file the search JSON is fetched through the public
[cors.dev](https://cors.dev) proxy (only the searched word is sent);
results are cached in the browser for a week. If that proxy or
Clip.Cafe is unreachable, the examples tab shows a link to the
Clip.Cafe search page instead, and the Tatoeba audio cards still work.

## Telegram bot

The app has a «ربات تلگرام» section in Stats & Settings. Each user
creates their own bot with @BotFather, pastes its token into the app
(stored only on their device, excluded from backups), and taps
«وصل کردن و تست ربات» which validates it via Telegram `getMe`.
Daily reminder toggle/time included. The bot backend lives in
[`bot/`](bot/README.md): daily reminder, word of the day, in-Telegram
quiz, add words by message, streak.

## Windows

Ready-made Windows app is in Releases:

- `Salva-Leitner-windows-x64.zip` — Windows 10/11 (64-bit)

Unzip it, open the **Salva Leitner** folder and run **Leitner.exe**.
No installation needed. The app is not code-signed, so on first launch
Windows SmartScreen may warn about an unknown publisher: click
**More info** → **Run anyway**. Your words are stored locally in the app,
same as the web version.

## Install (Windows)

Download `Salva-Leitner-Setup-1.0.0.exe` from the
[Releases](https://github.com/lilawmir09/salva-leitner/releases) page and
run it. It installs with one click, puts a **Salva Leitner** icon on your
desktop, and opens the app. No zip to extract and nothing else to set up.
Windows may show a SmartScreen warning because the installer is not code
signed; choose **More info** then **Run anyway** if you trust this release.
Your words are stored locally in the app, same as the web version.

## macOS (MacBook)

Ready-made Mac apps are in Releases:

- `Salva-Leitner-mac-arm64.zip` — Apple Silicon Macs (M1/M2/M3/M4)
- `Salva-Leitner-mac-x64.zip` — Intel Macs

Unzip, move **Salva Leitner.app** to Applications, and open it.
The app is not notarized by Apple, so on first launch macOS may warn
about an unidentified developer: right-click the app → **Open** →
**Open** again (or System Settings → Privacy & Security → Open Anyway).
Your words are stored locally in the app, same as the web version.

To build it yourself: `cd desktop && npm install && npm run pack:mac-arm64`
(or `pack:mac-x64` for Intel).
