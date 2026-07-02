"""Full AI integration test — tests roasts, awards, insights with real Groq API."""
import urllib.request
import urllib.error
import sys
import json

sys.stdout.reconfigure(encoding='utf-8')

BASE = "http://localhost:8000"

def get(path):
    resp = urllib.request.urlopen(f"{BASE}{path}", timeout=60)
    return json.loads(resp.read())

def post_file(path, filepath):
    with open(filepath, "rb") as f:
        data = f.read()
    boundary = "boundary_abc123"
    CRLF = b"\r\n"
    body = b"".join([
        b"--" + boundary.encode() + CRLF,
        b'Content-Disposition: form-data; name="file"; filename="sample_chat.txt"' + CRLF,
        b"Content-Type: text/plain" + CRLF + CRLF,
        data + CRLF,
        b"--" + boundary.encode() + b"--" + CRLF,
    ])
    req = urllib.request.Request(
        f"{BASE}{path}",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    resp = urllib.request.urlopen(req, timeout=30)
    return json.loads(resp.read())

try:
    # 1. Upload
    r = post_file("/api/upload", "tests/sample_chat.txt")
    sid = r["session_id"]
    print(f"[OK] Upload: {r['total_messages']} msgs, session={sid[:8]}...")

    # 2. Settings check
    s = get("/api/settings/status")
    print(f"[OK] AI configured: {s['ai_configured']} | model: {s['model']}")

    # 3. Roasts (calls Groq)
    print("\n[...] Generating roasts (calling Groq)...")
    roasts = get(f"/api/roasts/{sid}")
    print(f"[OK] Roasts: {len(roasts['roasts'])} roasts generated")
    for r in roasts["roasts"]:
        print(f"     {r['emoji']} {r['participant']}: {r['roast'][:80]}...")

    # 4. Awards (calls Groq)
    print("\n[...] Generating awards...")
    awards = get(f"/api/awards/{sid}")
    print(f"[OK] Awards: {len(awards['awards'])} awards")
    for a in awards["awards"]:
        print(f"     {a['emoji']} {a['participant']}: {a['award_title']}")

    # 5. Insights (calls Groq x4)
    print("\n[...] Generating insights...")
    insights = get(f"/api/insights/{sid}")
    print(f"[OK] Insights generated!")
    print(f"     Group summary: {insights['group_summary'][:100]}...")
    print(f"     Funny obs: {insights['funny_observations'][:80]}...")

    # 6. Participants (now with AI nicknames)
    participants = get(f"/api/participants/{sid}")
    print(f"\n[OK] Participants with AI data:")
    for p in participants:
        print(f"     {p['name']}: {p.get('ai_nickname', '?')} | {p['total_messages']} msgs")

    print("\n*** ALL AI TESTS PASSED ***")

except urllib.error.HTTPError as e:
    print(f"[ERROR] HTTP {e.code}: {e.read().decode()[:300]}")
except Exception as ex:
    import traceback
    traceback.print_exc()
    print(f"[ERROR] {ex}")
