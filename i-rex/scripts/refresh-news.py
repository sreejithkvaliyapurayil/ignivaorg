"""Fetch headline metadata from publisher feeds. Retain the last snapshot on outage."""
import concurrent.futures
import datetime as dt
import email.utils
import json
from pathlib import Path
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

FEEDS = (
    ("BBC News", "https://feeds.bbci.co.uk/news/technology/rss.xml", ("bbc.co.uk", "bbc.com")),
    ("TechCrunch", "https://techcrunch.com/feed/", ("techcrunch.com",)),
    ("The Verge", "https://www.theverge.com/rss/index.xml", ("theverge.com",)),
    ("WIRED", "https://www.wired.com/feed/rss", ("wired.com",)),
)
TOPIC = re.compile(r"\b(?:AI|artificial intelligence|robots?|robotics|robotic|humanoids?|machine learning|LLMs?|ChatGPT|OpenAI|Claude)\b", re.I)
ATOM = "{http://www.w3.org/2005/Atom}"
LIMIT = 4_000_000

def read_feed(feed):
    publisher, url, domains = feed
    request = urllib.request.Request(url, headers={"User-Agent": "I-REX News Reader/1.0"})
    with urllib.request.urlopen(request, timeout=12) as response:
        data = response.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError("Feed exceeded size limit")
    root = ET.fromstring(data)
    articles = []
    for item in root.findall("./channel/item") + root.findall(ATOM + "entry"):
        title = item.findtext("title") or item.findtext(ATOM + "title") or ""
        if not TOPIC.search(title):
            continue
        links = item.findall(ATOM + "link")
        url = item.findtext("link") or next((link.get("href") for link in links if link.get("rel", "alternate") == "alternate"), "")
        parsed = urllib.parse.urlsplit(url or "")
        host = parsed.hostname or ""
        if parsed.scheme != "https" or not any(host == domain or host.endswith("." + domain) for domain in domains):
            continue
        date = item.findtext("pubDate") or item.findtext(ATOM + "published") or item.findtext(ATOM + "updated") or ""
        try:
            parsed_date = email.utils.parsedate_to_datetime(date) if item.findtext("pubDate") else dt.datetime.fromisoformat(date.replace("Z", "+00:00"))
            if parsed_date.tzinfo is None:
                continue
            date = parsed_date.astimezone(dt.timezone.utc).isoformat()
        except (ValueError, TypeError):
            continue
        articles.append({"title": " ".join(title.split()), "url": parsed._replace(fragment="").geturl(), "publisher": publisher, "publishedAt": date})
    return articles

def main():
    target = Path(__file__).resolve().parents[1] / "public" / "news.json"
    try:
        previous = json.loads(target.read_text())["articles"]
    except (FileNotFoundError, ValueError, KeyError):
        previous = []
    fresh = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(FEEDS)) as pool:
        futures = {pool.submit(read_feed, feed): feed[0] for feed in FEEDS}
        for future in concurrent.futures.as_completed(futures):
            try:
                fresh.extend(future.result())
            except (OSError, ValueError, ET.ParseError) as exc:
                print(f"{futures[future]} feed unavailable: {exc}")
    if not fresh:
        print("No eligible headlines fetched. Retaining existing snapshot.")
        return
    now = dt.datetime.now(dt.timezone.utc)
    cutoff = (now - dt.timedelta(days=14)).isoformat()
    combined = {item["url"]: item for item in previous + fresh if cutoff <= item["publishedAt"] <= now.isoformat()}
    articles = sorted(combined.values(), key=lambda article: article["publishedAt"], reverse=True)[:30]
    output = {"articles": articles}
    staging = target.with_suffix(".tmp")
    staging.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    staging.replace(target)
    print(f"Updated news snapshot with {len(articles)} headlines.")

if __name__ == "__main__":
    main()
