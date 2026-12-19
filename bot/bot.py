#!/usr/bin/env python3
"""Salva Leitner Telegram bot — raw Bot API, no dependencies.

Token comes ONLY from the TELEGRAM_BOT_TOKEN environment variable
(provided via environment variable at runtime; never hard-code or commit it).

Features: /start, daily reminder, word of the day, quiz with inline
buttons, add word by message, streak. Data in data.json next to this file.
"""
import hashlib, json, os, random, threading, time
import urllib.parse, urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
API = f"https://api.telegram.org/bot{TOKEN}"
DATA_FILE = Path(__file__).with_name("data.json")
REMINDER_TIME = os.environ.get("REMINDER_TIME", "09:00")  # HH:MM local
DAILY_CAP = int(os.environ.get("DAILY_CAP", "10"))
GAPS = [1, 2, 4, 8, 16]

SEED = [
    {"word": "courage", "meaning": "شجاعت"},
    {"word": "achieve", "meaning": "دست یافتن، موفق شدن"},
    {"word": "acquire", "meaning": "به دست آوردن"},
    {"word": "enthusiasm", "meaning": "اشتیاق"},
    {"word": "accomplish", "meaning": "به انجام رساندن"},
]
_lock = threading.Lock()

def load():
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text(encoding="utf-8"))
        except Exception:
            try: DATA_FILE.replace(DATA_FILE.with_suffix(".json.corrupt"))
            except Exception: pass
    return {"chats": {}}

def save(data):
    tmp = DATA_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(DATA_FILE)  # atomic: a crash never truncates data.json

def chat_state(data, chat_id):
    c = data["chats"].setdefault(str(chat_id), {
        "words": [dict(w, box=1, due=str(date.today())) for w in SEED],
        "streak": 0, "last_day": None, "reminded_on": None, "quiz": None})
    return c

def api(method, **params):
    body = urllib.parse.urlencode(
        {k: (json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v)
         for k, v in params.items() if v is not None}).encode()
    req = urllib.request.Request(f"{API}/{method}", data=body)
    with urllib.request.urlopen(req, timeout=35) as r:
        return json.loads(r.read().decode())

def send(chat_id, text, keyboard=None):
    kw = {"chat_id": chat_id, "text": text}
    if keyboard:
        kw["reply_markup"] = {"inline_keyboard": keyboard}
    return api("sendMessage", **kw)

def translate(word):
    """Best-effort EN->FA meaning; empty string on failure."""
    try:
        q = urllib.parse.urlencode({"client": "dict-chrome-ex", "sl": "en", "tl": "fa", "q": word})
        req = urllib.request.Request(
            f"https://clients5.google.com/translate_a/t?{q}",
            headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=10) as r:
            out = json.loads(r.read().decode())
        if isinstance(out, list) and out and isinstance(out[0], str):
            return out[0]
    except Exception:
        pass
    return ""

def word_of_day(words):
    if not words:
        return None
    idx = int(hashlib.md5(str(date.today()).encode()).hexdigest(), 16) % len(words)
    return words[idx]

def due_words(c):
    today = str(date.today())
    return [w for w in c["words"] if w.get("due", today) <= today][:DAILY_CAP]

def touch_streak(c):
    today, yesterday = str(date.today()), str(date.today() - timedelta(days=1))
    if c["last_day"] == today:
        pass
    elif c["last_day"] == yesterday:
        c["streak"] += 1
    else:
        c["streak"] = 1
    c["last_day"] = today

def start_quiz(chat_id, c):
    pool = due_words(c) or c["words"]
    if len(pool) < 2:
        send(chat_id, "اول چند لغت اضافه کن تا تست بگیرم. فقط لغت رو برام بفرست.")
        return
    w = random.choice(pool)
    others = random.sample([x for x in c["words"] if x is not w],
                             min(3, len(c["words"]) - 1))
    options = list(dict.fromkeys([w["meaning"]] + [o["meaning"] for o in others]))
    random.shuffle(options)
    c["quiz"] = {"word": w["word"], "answer": w["meaning"], "options": options}
    kb = [[{"text": o, "callback_data": f"quiz:{i}"}] for i, o in enumerate(options)]
    send(chat_id, f"معنی این لغت چیه؟\n\n<b>{w['word']}</b>".replace("<b>", "").replace("</b>", ""), kb)

def handle_message(msg):
    chat_id, text = msg["chat"]["id"], (msg.get("text") or "").strip()
    if text.startswith("/") and "@" in text.split()[0]:
        text = text.split("@", 1)[0] + (" " + text.split(None, 1)[1] if len(text.split(None, 1)) > 1 else "")
    if not text:
        return
    with _lock:
        data = load(); c = chat_state(data, chat_id)
        if text.startswith("/start"):
            send(chat_id, "سلام! من ربات سالوا لایتنرم 🤖\n"
                          "هر روز یادآوری مرور می‌فرستم.\n\n"
                          "/word لغت روز\n/quiz تست\n/streak زنجیره روزانه\n"
                          "برای اضافه کردن لغت، فقط خود لغت رو بفرست.")
        elif text.startswith("/word"):
            w = word_of_day(c["words"])
            send(chat_id, f"لغت روز: {w['word']}\nمعنی: {w['meaning']}" if w else "هنوز لغتی نیست.")
        elif text.startswith("/quiz"):
            start_quiz(chat_id, c)
        elif text.startswith("/streak"):
            send(chat_id, f"زنجیره روزانه‌ت: {c['streak']} روز 🔥\nلغت‌های امروز: {len(due_words(c))}")
        elif text.startswith("/add"):
            add_word(chat_id, c, text[4:].strip())
        elif text.startswith("/"):
            send(chat_id, "دستور رو نشناختم. /start رو بزن.")
        else:
            add_word(chat_id, c, text)
        save(data)

def add_word(chat_id, c, raw):
    # "word" or "word - معنی"
    if " - " in raw:
        word, meaning = [x.strip() for x in raw.split(" - ", 1)]
    else:
        word, meaning = raw.strip(), ""
    if not word or len(word) > 60:
        send(chat_id, "لغت رو بفرست، مثلاً: courage")
        return
    if any(w["word"].lower() == word.lower() for w in c["words"]):
        send(chat_id, f"«{word}» قبلاً هست.")
        return
    meaning = meaning or translate(word) or "—"
    c["words"].append({"word": word, "meaning": meaning, "box": 1, "due": str(date.today())})
    send(chat_id, f"اضافه شد ✓\n{word} = {meaning}")

def handle_callback(cb):
    chat_id = cb["message"]["chat"]["id"]
    data_cb = cb.get("data", "")
    with _lock:
        data = load(); c = chat_state(data, chat_id)
        if data_cb.startswith("quiz:") and c.get("quiz"):
            opts = c["quiz"].get("options") or []
            try: chosen = opts[int(data_cb.split(":")[1])]
            except Exception: chosen = ""
            word, answer = c["quiz"]["word"], c["quiz"]["answer"]
            rec = next((w for w in c["words"] if w["word"] == word), None)
            if chosen == answer:
                touch_streak(c)
                if rec:
                    rec["box"] = min(len(GAPS), rec.get("box", 1) + 1)
                    rec["due"] = str(date.today() + timedelta(days=GAPS[rec["box"] - 1]))
                send(chat_id, f"آفرین ✓ {word} = {answer}\nزنجیره: {c['streak']} روز 🔥")
            else:
                if rec:
                    rec["box"] = 1
                    rec["due"] = str(date.today() + timedelta(days=1))
                send(chat_id, f"نشد. {word} = {answer}\nفردا دوباره مرور می‌شه.")
            c["quiz"] = None
        save(data)
    try:
        api("answerCallbackQuery", callback_query_id=cb["id"])
    except Exception:
        pass

def reminder_loop():
    while True:
        try:
            now = datetime.now()
            if now.strftime("%H:%M") >= REMINDER_TIME:
                with _lock:
                    data = load()
                    for chat_id, c in data["chats"].items():
                        if c.get("reminded_on") != str(date.today()):
                            due = due_words(c)
                            if not due:
                                c["reminded_on"] = str(date.today()); continue
                            w = word_of_day(c["words"])
                            msg = f"صبح بخیر! امروز {len(due)} لغت برای مرور داری 📚"
                            if w:
                                msg += f"\nلغت روز: {w['word']} = {w['meaning']}"
                            msg += "\n/quiz برای شروع تست"
                            try:
                                send(int(chat_id), msg)
                                c["reminded_on"] = str(date.today())
                            except Exception:
                                pass
                    save(data)
        except Exception:
            pass
        time.sleep(60)

def main():
    if not TOKEN:
        raise SystemExit("TELEGRAM_BOT_TOKEN env var is required.")
    me = api("getMe")
    if not me.get("ok"):
        raise SystemExit("Bot token rejected by Telegram (getMe failed).")
    print("Bot: @" + me["result"].get("username", "?"))
    try: api("deleteWebhook")  # polling and webhook cannot coexist
    except Exception: pass
    threading.Thread(target=reminder_loop, daemon=True).start()
    offset = -1  # skip backlog accumulated while offline
    print("Salva Leitner bot running…")
    while True:
        try:
            res = api("getUpdates", offset=offset, timeout=30)
            for upd in res.get("result", []):
                offset = upd["update_id"] + 1
                if "message" in upd:
                    handle_message(upd["message"])
                elif "callback_query" in upd:
                    handle_callback(upd["callback_query"])
        except Exception as e:
            print("poll error:", e)
            time.sleep(5)

if __name__ == "__main__":
    main()
