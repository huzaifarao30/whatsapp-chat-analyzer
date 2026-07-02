"""Quick integration test for the upload endpoint."""
import urllib.request
import sys
import json

# Fix Windows console encoding
sys.stdout.reconfigure(encoding='utf-8')

with open('tests/sample_chat.txt', 'rb') as f:
    data = f.read()

boundary = 'boundary123456'
CRLF = b'\r\n'
body = b''.join([
    b'--' + boundary.encode() + CRLF,
    b'Content-Disposition: form-data; name="file"; filename="sample_chat.txt"' + CRLF,
    b'Content-Type: text/plain' + CRLF + CRLF,
    data + CRLF,
    b'--' + boundary.encode() + b'--' + CRLF,
])

req = urllib.request.Request(
    'http://localhost:8000/api/upload',
    data=body,
    headers={'Content-Type': f'multipart/form-data; boundary={boundary}'},
    method='POST',
)

try:
    resp = urllib.request.urlopen(req)
    result = json.loads(resp.read())
    print('[OK] Upload SUCCESS')
    print(f"  Session ID: {result['session_id']}")
    print(f"  Total messages: {result['total_messages']}")
    print(f"  Participants: {result['participants']}")
    session_id = result['session_id']

    # Test dashboard
    resp2 = urllib.request.urlopen(f'http://localhost:8000/api/dashboard/{session_id}')
    dash = json.loads(resp2.read())
    print('[OK] Dashboard SUCCESS')
    print(f"  Total: {dash['total_messages']} msgs, {dash['total_participants']} participants")
    print(f"  Most active: {dash['most_active_participant']}")
    print(f"  Duration: {dash['chat_duration_days']} days")

    # Test analytics
    resp3 = urllib.request.urlopen(f'http://localhost:8000/api/analytics/{session_id}')
    analytics = json.loads(resp3.read())
    print('[OK] Analytics SUCCESS')
    print(f"  Hourly data points: {len(analytics['messages_per_hour'])}")
    print(f"  Emoji frequency: {len(analytics['emoji_frequency'])} emojis found")

    # Test participants
    resp4 = urllib.request.urlopen(f'http://localhost:8000/api/participants/{session_id}')
    participants = json.loads(resp4.read())
    print('[OK] Participants SUCCESS')
    for p in participants:
        print(f"  {p['name']}: {p['total_messages']} msgs ({p['percentage']}%)")

    # Test search
    resp5 = urllib.request.urlopen(f'http://localhost:8000/api/search/{session_id}?q=dinner&search_type=keyword')
    search = json.loads(resp5.read())
    print(f'[OK] Search SUCCESS - found {search["total"]} results for "dinner"')

    # Test timeline
    resp6 = urllib.request.urlopen(f'http://localhost:8000/api/timeline/{session_id}?page=1&page_size=10')
    timeline = json.loads(resp6.read())
    print(f'[OK] Timeline SUCCESS - {timeline["total"]} total messages, page 1 has {len(timeline["messages"])}')

    print('\n*** ALL INTEGRATION TESTS PASSED ***')

except urllib.error.HTTPError as e:
    body = e.read().decode()
    print(f'[ERROR] HTTP {e.code}: {body}')
except Exception as e:
    print(f'[ERROR] {type(e).__name__}: {e}')
