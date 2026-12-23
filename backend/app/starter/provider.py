"""Talks to an AI provider with your own key. The key comes from a secret, never from this file.

Secrets it reads:
  AI_API_KEY, AI_BASE_URL, AI_MODEL              for chat (any "OpenAI-compatible" provider)
  EMBED_API_KEY, EMBED_BASE_URL, EMBED_MODEL     for search by meaning (optional)
"""
import json
import os
import time
import urllib.error
import urllib.request


class AIError(ValueError):
    """The AI provider couldn't answer."""


def _env_file():
    # On your own computer, secrets can live in a file called .env. Never share or upload that file.
    if os.path.exists(".env"):
        with open(".env") as f:
            for line in f:
                if "=" in line and not line.lstrip().startswith("#"):
                    key, value = line.strip().split("=", 1)
                    os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


_env_file()


def _secret(name):
    value = os.environ.get(name)
    if not value:
        raise AIError(f"Add a secret called {name} first. See README.md.")
    return value


def _post(url, key, body, tries=3):
    request = urllib.request.Request(url, json.dumps(body).encode(), {
        "Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "my-agent/1.0"})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                raise AIError("The provider refused your key. Check the secret.") from None
            if error.code != 429 and error.code < 500:
                raise AIError(f"The provider couldn't use that request (error {error.code}).") from None
        except (urllib.error.URLError, TimeoutError):
            pass
        if attempt < tries - 1:
            time.sleep(2 * (attempt + 1))
    raise AIError("The AI service is busy. Please try again in a minute.")


def chat(messages, tools=None, temperature=0.7):
    """Send a whole conversation. Returns the model's message, which may ask for a tool."""
    body = {"model": _secret("AI_MODEL"), "messages": messages, "temperature": temperature, "max_tokens": 600}
    if tools:
        body["tools"] = tools
    data = _post(_secret("AI_BASE_URL").rstrip("/") + "/chat/completions", _secret("AI_API_KEY"), body)
    message = data["choices"][0]["message"]
    out = {"role": "assistant", "content": message.get("content")}
    if message.get("tool_calls"):
        out["tool_calls"] = message["tool_calls"]
    return out


def ask(prompt, system=None, temperature=0.7):
    messages = [{"role": "system", "content": system}] if system else []
    return chat(messages + [{"role": "user", "content": prompt}], temperature=temperature)["content"] or ""


def embed(text):
    """Turn a text, or a list of texts, into numbers that capture meaning."""
    many = isinstance(text, list)
    data = _post(_secret("EMBED_BASE_URL").rstrip("/") + "/embeddings", _secret("EMBED_API_KEY"),
                 {"model": _secret("EMBED_MODEL"), "input": text if many else [text]})
    vectors = [row["embedding"] for row in sorted(data["data"], key=lambda row: row.get("index", 0))]
    return vectors if many else vectors[0]
