"""Can the server take a whole class at once? Runs a live session's worth of traffic in about 40 seconds.

    python scripts/load_test.py                 # 30 learners
    python scripts/load_test.py --learners 100

It starts its own copy of the app with a throwaway database and a fake AI provider that takes a second to answer, so it
never touches real data, real learners or a real key. Every learner opens their dashboard and the week 1 lab at the same
moment (the worst case: "open the lab, everyone"), then works through steps: saving code, calling the AI, checking.
It measures this machine, so run it on the server you'll use, before the course.
"""
import argparse
import os
import random
import statistics
import subprocess
import sys
import tempfile
import threading
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import httpx

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
AI_SECONDS = 1.0
LIMITS = {"Open dashboard": 1500, "Open lab": 1500, "Save code": 800, "Pass a step": 1000, "AI reply": 1000 * AI_SECONDS + 1500}


class AIServer(ThreadingHTTPServer):
    request_queue_size = 256  # the default of 5 would make this fake the slow part


class SlowAI(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_POST(self):
        self.rfile.read(int(self.headers.get("content-length", 0)))
        time.sleep(AI_SECONDS)
        body = b'{"choices":[{"message":{"role":"assistant","content":"Hello!"}}],"usage":{"prompt_tokens":20,"completion_tokens":5}}'
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


def make_learners(url, count):
    from app.db import Database
    from app.models import Application, Learner
    with Database(url).Session() as s:
        s.add_all(Learner(
            name=f"Learner {i}", email=f"load{i}@example.com", token=f"load-test-token-{i:04d}",
            application=Application(name=f"Learner {i}", email=f"load{i}@example.com", whatsapp="0800", is_adult=True, city="Lagos",
                                    occupation="student", device="phone_only", live_sessions="yes", lab_hours="2_4",
                                    coded_before="never", problem="Load test", commits=True, status="accepted")) for i in range(count))
        s.commit()
    return [f"load-test-token-{i:04d}" for i in range(count)]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--learners", type=int, default=30)
    parser.add_argument("--seconds", type=int, default=30)
    parser.add_argument("--port", type=int, default=8390)
    args = parser.parse_args()
    ai = AIServer(("127.0.0.1", 0), SlowAI)
    threading.Thread(target=ai.serve_forever, daemon=True).start()
    times, errors, lock = defaultdict(list), defaultdict(int), threading.Lock()

    with tempfile.TemporaryDirectory() as folder:
        url = f"sqlite:///{folder}/load.db"
        env = {**os.environ, "DATABASE_URL": url, "SECRET_KEY": "load-test", "ADMIN_EMAIL": "", "ADMIN_PASSWORD": "", "SMTP_HOST": "",
               "AI_BASE_URL": f"http://127.0.0.1:{ai.server_port}/v1", "AI_API_KEY": "fake", "AI_MODELS": "fake",
               "AI_BACKUP_API_KEY": "", "SENTRY_DSN": "", "AI_DAILY_LIMIT": "100000", "AI_DAILY_BUDGET": "1000000"}
        run = lambda *a: [sys.executable, "-m", *a]  # noqa: E731
        subprocess.run(run("app.cli", "migrate"), cwd=BACKEND, env=env, check=True, capture_output=True)
        tokens = make_learners(url, args.learners)
        server = subprocess.Popen(run("uvicorn", "app.main:app", "--port", str(args.port), "--log-level", "warning"), cwd=BACKEND, env=env)
        try:
            base = f"http://127.0.0.1:{args.port}/api"
            for _ in range(100):
                try:
                    if httpx.get(f"{base}/health").is_success:
                        break
                except httpx.HTTPError:
                    time.sleep(0.1)
            together, end = threading.Barrier(args.learners), time.monotonic() + args.seconds

            def one(token):
                rng = random.Random(token)
                with httpx.Client(timeout=30) as client:
                    def call(name, method, path, **kw):
                        start = time.perf_counter()
                        try:
                            r = client.request(method, f"{base}/learner/{token}{path}", **kw)
                            problem = None if r.is_success else f"{name}: {r.status_code} {r.text[:80]}"
                        except httpx.HTTPError as e:
                            r, problem = None, f"{name}: {type(e).__name__}"
                        with lock:
                            times[name].append((time.perf_counter() - start) * 1000)
                            if problem:
                                errors[problem] += 1
                        return r

                    together.wait()
                    call("Open dashboard", "GET", "")
                    r = call("Open lab", "GET", "/labs/1")
                    if r is None or not r.is_success:
                        return
                    steps = [s for s in r.json()["steps"] if s["kind"] in ("code", "gaps", "order")]
                    n = 0
                    while time.monotonic() < end:
                        n += 1
                        step = steps[n % len(steps)]
                        for _ in range(2):
                            time.sleep(rng.uniform(0.3, 1.2))
                            call("Save code", "PUT", f"/labs/1/steps/{step['id']}/code", json={"code": f"{step['starter']}# {n} {rng.random()}"})
                        call("AI reply", "POST", "/ai/chat", json={"messages": [{"role": "user", "content": f"Hello {token} {n}"}]})
                        call("Pass a step", "POST", f"/labs/1/steps/{step['id']}", json={"code": step["solution"]})

            with ThreadPoolExecutor(args.learners) as pool:
                list(pool.map(one, tokens))
        finally:
            server.terminate()
            server.wait(10)
            ai.shutdown()

    total = sum(map(len, times.values()))
    print(f"\n{args.learners} learners, {total} requests in {args.seconds} seconds\n")
    print(f"{'':16}{'count':>7}{'typical':>10}{'slowest 5%':>12}{'worst':>9}")
    ok = not errors
    for name, limit in LIMITS.items():
        ms = sorted(times[name]) or [0]
        p95 = ms[min(len(ms) - 1, int(len(ms) * 0.95))]
        ok &= p95 <= limit
        print(f"{name:16}{len(ms):7}{statistics.median(ms):8.0f}ms{p95:10.0f}ms{ms[-1]:7.0f}ms{'' if p95 <= limit else '  too slow'}")
    for problem, count in errors.items():
        print(f"{count} x {problem}")
    print("\nReady for this class size." if ok else "\nNot ready for this class size. See above.")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
