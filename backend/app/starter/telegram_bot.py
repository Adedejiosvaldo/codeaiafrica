"""Your agent on Telegram. Message @BotFather to make a bot, then add its token as a secret: TELEGRAM_TOKEN.

Run it with: python telegram_bot.py   (it works for as long as this program is running)
"""
import json
import os
import time
import urllib.error
import urllib.request

import provider  # noqa: F401  (loads .env)
from agent import NAME
from safety import answer, new_chat


def call(method, **data):
    url = f"https://api.telegram.org/bot{os.environ['TELEGRAM_TOKEN']}/{method}"
    request = urllib.request.Request(url, json.dumps(data).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=70) as response:
        return json.load(response)["result"]


def main():
    chats, offset = {}, 0
    print(NAME, "is listening. Press Ctrl+C to stop.")
    while True:
        try:
            for update in call("getUpdates", offset=offset, timeout=50):
                offset = update["update_id"] + 1
                message = update.get("message") or {}
                if "text" not in message:
                    continue
                person = message["chat"]["id"]
                if message["text"] == "/start":
                    chats[person] = new_chat()
                    reply = f"Hello, I'm {NAME}. I'm an AI, so I can be wrong. Please don't send me passwords or PINs."
                else:
                    reply = answer(person, message["text"], chats.setdefault(person, new_chat()))
                call("sendMessage", chat_id=person, text=reply[:4000])
        except (urllib.error.URLError, TimeoutError, KeyError) as error:
            # Print only the kind of error: the full text can include your token
            print("Connection problem:", type(error).__name__)
            time.sleep(5)


if __name__ == "__main__":
    if not os.environ.get("TELEGRAM_TOKEN"):
        raise SystemExit("Add a secret called TELEGRAM_TOKEN first. See README.md.")
    main()
