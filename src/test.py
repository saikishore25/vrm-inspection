
import requests

ip = "192.168.1.18"
username = "admin"
password = "Eternal$12"

urls = [
    f"http://{ip}/cgi-bin/snapshot.cgi?chn=1&u={username}&p={password}",
    f"http://{ip}/cgi-bin/snapshot.cgi?1",
    f"http://{ip}/axis-cgi/mjpg/video.cgi",
]

for url in urls:
    try:
        resp = requests.get(url, timeout=3)
        print(url, resp.status_code, resp.headers.get("Content-Type", ""))
        if resp.status_code == 200 and resp.headers.get("Content-Type","").startswith("image"):
            open("snap.jpg","wb").write(resp.content)
            print("✅ Snapshot found at:", url)
            break
    except Exception as e:
        print("Error:", url, e)








        