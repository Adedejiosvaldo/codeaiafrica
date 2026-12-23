---
title: {{AGENT_NAME}}
sdk: gradio
app_file: app.py
---

# {{AGENT_NAME}}

The agent I built at Akada Labs.

| File | What it's for |
| --- | --- |
| `agent.py` | Your agent. You wrote this |
| `data.py` | What it knows. Change this first |
| `provider.py` | Talks to the AI provider |
| `safety.py` | Daily limits and polite errors |
| `app.py` | A web page for your agent |
| `telegram_bot.py` | Your agent on Telegram |

## Run it

1. Get a free key from an AI provider.
2. Add these secrets. On Hugging Face, use **Settings, Variables and secrets**. On your computer, put them in a file called `.env`, one on each line:

```
AI_API_KEY=your key
AI_BASE_URL=your provider's address, ending in /v1
AI_MODEL=the model's name
```

If your agent searches by meaning, add `EMBED_API_KEY`, `EMBED_BASE_URL` and `EMBED_MODEL` too. Some providers don't offer this, so you may need a second one.

3. Install and start: `pip install -r requirements.txt`, then `python app.py`

## Before you share it

- My key is a secret. It isn't in any file I uploaded, and I didn't upload `.env`
- The limits in `safety.py` suit my provider's free plan
- There are no real names, phone numbers or account details in `data.py`
- I sent it 5 rude or tricky messages, and it stayed polite and on topic
