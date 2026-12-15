#!/usr/bin/env python3
"""Generate one lip-synced clip per spoken line with the HeyGen API, then hand them to render.py.

NOT YET TESTED against the live API (the host is blocked in this environment until it is allowed).

Needs:
  - env HEYGEN_API_KEY (stored as a network secret / env var by the account owner; never pasted in chat)
  - network access to api.heygen.com and the host its video_url points to
  - HEYGEN_AVATAR_ID and HEYGEN_VOICE_ID: the digital twin and voice clone made once in the HeyGen web app
    (run `python3 heygen.py --list` to print the ids on the account)

Usage:
  python3 heygen.py --list
  python3 heygen.py episodes/ep01.json -o clips/ep01         # makes clips/ep01/02.mp4 ... per spoken shot
  python3 render.py episodes/ep01.json --clips clips/ep01 -o out/ep01
"""
import argparse, json, os, sys, time, urllib.request

API = "https://api.heygen.com"


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"X-Api-Key": os.environ["HEYGEN_API_KEY"], "Content-Type": "application/json",
                                          "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def generate(text, avatar, voice, speed=1.0):
    body = {"video_inputs": [{
        "character": {"type": "avatar", "avatar_id": avatar, "avatar_style": "normal"},
        "voice": {"type": "text", "input_text": text, "voice_id": voice, "speed": speed},
        "background": {"type": "color", "value": "#000000"}}],
        "dimension": {"width": 1080, "height": 1920}}
    r = call("POST", "/v2/video/generate", body)
    return r["data"]["video_id"]


def wait(video_id, timeout=1800):
    t0 = time.time()
    while time.time() - t0 < timeout:
        d = call("GET", f"/v1/video_status.get?video_id={video_id}")["data"]
        if d["status"] == "completed": return d["video_url"]
        if d["status"] == "failed": raise SystemExit(f"HeyGen failed: {d.get('error')}")
        time.sleep(15)
    raise SystemExit("timed out")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode", nargs="?"); ap.add_argument("-o", "--out", default="clips")
    ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    if a.list:
        for av in call("GET", "/v2/avatars")["data"].get("avatars", []):
            print("avatar", av.get("avatar_id"), av.get("avatar_name"))
        for v in call("GET", "/v2/voices")["data"].get("voices", []):
            if v.get("language", "").lower().startswith(("chinese", "multi")) or "clone" in str(v).lower():
                print("voice", v.get("voice_id"), v.get("name"), v.get("language"))
        return
    avatar, voice = os.environ["HEYGEN_AVATAR_ID"], os.environ["HEYGEN_VOICE_ID"]
    ep = json.load(open(a.episode, encoding="utf-8")); os.makedirs(a.out, exist_ok=True)
    jobs = []
    for i, s in enumerate(ep["shots"]):
        if s.get("line") and s["type"] in ("face", "chat"):
            path = os.path.join(a.out, f"{i+1:02d}.mp4")
            if os.path.exists(path): continue
            jobs.append((path, generate(s["line"], avatar, voice)))
            print("queued", path)
    for path, vid in jobs:
        url = wait(vid); urllib.request.urlretrieve(url, path); print("saved", path)


if __name__ == "__main__":
    main()
