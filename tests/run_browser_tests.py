#!/usr/bin/env python3
"""Run tests/browser_test.html in headless Firefox and print the results.

    python3 tests/run_browser_tests.py [--browser firefox|chromium|google-chrome]

Starts a local web server on the project folder, opens the test page headless, and waits for the
page to POST its results back. Exit code 0 if every check passed.
"""
import argparse
import functools
import http.server
import json
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
results = {}
done = threading.Event()


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/__results":
            body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            results["items"] = json.loads(body)
            self.send_response(204)
            self.end_headers()
            done.set()
        else:
            self.send_error(404)

    def log_message(self, *args):  # keep the output readable
        pass


def stop(proc):
    """Wait for the browser to close itself (the test page calls window.close()), else terminate it."""
    try:
        proc.wait(20)
        return
    except subprocess.TimeoutExpired:
        pass
    try:
        proc.terminate()
        proc.wait(10)
    except (PermissionError, ProcessLookupError, subprocess.TimeoutExpired):
        # e.g. AppArmor may forbid signalling a snap-packaged browser from an editor terminal
        print(f"warning: could not stop the browser (pid {proc.pid}); close it manually", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--browser", default="firefox")
    ap.add_argument("--timeout", type=int, default=90)
    args = ap.parse_args()
    exe = shutil.which(args.browser)
    if not exe:
        sys.exit(f"{args.browser} not found")

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/tests/browser_test.html"

    # The profile lives inside the project: snap-packaged browsers cannot see the system /tmp.
    with tempfile.TemporaryDirectory(dir=ROOT / "tests", prefix="browser-profile-") as profile:
        if "firefox" in args.browser:
            # Let the test page close the window when it is done, so Firefox exits by itself.
            Path(profile, "user.js").write_text('user_pref("dom.allow_scripts_to_close_windows", true);\n'
                                                'user_pref("browser.shell.checkDefaultBrowser", false);\n'
                                                'user_pref("datareporting.policy.dataSubmissionEnabled", false);\n')
            cmd = [exe, "--headless", "--no-remote", "--profile", profile, url]
        else:
            cmd = [exe, "--headless=new", f"--user-data-dir={profile}", url]
        proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            finished = done.wait(args.timeout)
        finally:
            stop(proc)
    server.shutdown()

    if not finished:
        sys.exit(f"no results after {args.timeout}s ({url})")
    items = results["items"]
    for r in items:
        print(("ok   " if r["ok"] else "FAIL ") + r["name"] + (f"  -> {r['detail']}" if r["detail"] else ""))
    failed = [r for r in items if not r["ok"]]
    print(f"\n{len(items) - len(failed)}/{len(items)} checks passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
