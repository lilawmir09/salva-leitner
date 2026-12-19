# Salva Leitner Telegram Bot

Daily review reminder, word of the day, in-Telegram quiz, add words by
message, and streak tracking for Salva Leitner. Pure Python 3 standard
library — no packages to install.

## Setup
1. In Telegram, message **@BotFather**, send `/newbot`, pick a name and a
   username ending in `bot`.
2. Keep the bot token secret — never commit it to this repo. Provide it
   to the bot at runtime as the `TELEGRAM_BOT_TOKEN` environment
   variable.
3. Run:
   ```
   TELEGRAM_BOT_TOKEN=... REMINDER_TIME=09:00 python3 bot.py
   ```
   Optional env: `REMINDER_TIME` (HH:MM local, default 09:00),
   `DAILY_CAP` (max words per day, default 10).
4. Open the bot in Telegram and send `/start`.

## Commands
- `/start` — welcome + help
- `/word` — word of the day with meaning
- `/quiz` — multiple-choice quiz (inline buttons); correct answers move
  the word forward (1/2/4/8/16-day gaps), wrong answers restart it
- `/streak` — daily streak + today's due count
- `/add courage` or just send `courage` — add a word (meaning auto-fetched)
- `courage - شجاعت` — add with your own meaning

Data is stored in `data.json` next to `bot.py` (created on first run,
git-ignored). The daily reminder is sent once per day at/after
`REMINDER_TIME` to every chat that has talked to the bot.

## In-app reminder (no server)
The app itself can send the daily reminder through each user's own bot:
paste the token in Settings, press connect, send /start to the bot,
press connect again — the app learns the chat id, sends a test message,
and then sends the due-words reminder at the chosen time whenever the
app is open (catching up later the same day if it was closed).
This `bot.py` remains the always-on option (quiz/word-of-day in Telegram)
for anyone who can keep a small Python process running.
