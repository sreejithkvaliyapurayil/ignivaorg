"""Fetch headline metadata from publisher feeds. Retain the last snapshot on outage."""
import concurrent.futures
import datetime as dt
import email.utils
import json
from pathlib import Path
import html
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

FEEDS = (
    ("BBC News", "https://feeds.bbci.co.uk/news/technology/rss.xml", ("bbc.co.uk", "bbc.com")),
    ("TechCrunch", "https://techcrunch.com/feed/", ("techcrunch.com",)),
    ("The Verge", "https://www.theverge.com/rss/index.xml", ("theverge.com",)),
    ("ET Datacenters", "https://datacenters.economictimes.indiatimes.com/rss/topstories", ("economictimes.indiatimes.com",)),
    ("The Economic Times", "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms", ("economictimes.indiatimes.com",)),
    ("The Robot Report", "https://www.therobotreport.com/feed/", ("therobotreport.com",)),
    ("WIRED", "https://www.wired.com/feed/rss", ("wired.com",)),
)
TOPIC = re.compile(r"\b(?:AI|artificial intelligence|robots?|robotics|robotic|humanoids?|machine learning|LLMs?|ChatGPT|OpenAI|Claude)\b", re.I)
DATA_CENTRE = re.compile(r"\b(?:data[ -]?cent(?:er|re)s?|hyperscalers?|compute campus|cloud region)\b", re.I)
INDIA = re.compile(r"\b(?:India|Indian|Bharat|Mumbai|Chennai|Bengaluru|Bangalore|Hyderabad|Kerala|Kochi|Noida|Gujarat|Pune|Kolkata|Delhi|Maharashtra|Tamil Nadu|Telangana|Andhra Pradesh)\b", re.I)
ROBOTICS = re.compile(r"\b(?:robots?|robotics|robotic|humanoids?|physical AI)\b", re.I)
STARTUP = re.compile(r"\b(?:start[ -]?ups?|founders?|funding|raises?|venture|seed|series [a-e]|backed)\b", re.I)
COMPANY = re.compile(r"\b(?:OpenAI|Anthropic|Nvidia|Google|Alphabet|DeepMind|Microsoft|Meta|xAI|Mistral|Perplexity|Cohere|DeepSeek|Sakana|companies|company|startup|funding|acquires?)\b", re.I)

def classify(title, context):
    if DATA_CENTRE.search(title) and INDIA.search(context):
        return "india-data-centres"
    if ROBOTICS.search(title) and STARTUP.search(context):
        return "robotics-startups"
    if TOPIC.search(title) and COMPANY.search(context):
        return "ai-companies"
    return "other" if TOPIC.search(title) or ROBOTICS.search(title) else None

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
        summary = item.findtext("description") or item.findtext(ATOM + "summary") or ""
        context = title + " " + html.unescape(re.sub(r"<[^>]*>", " ", summary))
        topic = classify(title, context)
        if topic is None:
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
        articles.append({"title": " ".join(title.split()), "url": parsed._replace(fragment="").geturl(), "publisher": publisher, "publishedAt": date, "topic": topic})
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
    limits = {"india-data-centres": 90, "robotics-startups": 30}
    combined = {}
    for item in previous + fresh:
        item.setdefault("topic", classify(item["title"], item["title"]) or "other")
        cutoff = (now - dt.timedelta(days=limits.get(item["topic"], 14))).isoformat()
        if cutoff <= item["publishedAt"] <= now.isoformat():
            combined[item["url"]] = item
    priority = {"ai-companies": 0, "india-data-centres": 1, "robotics-startups": 2, "other": 3}
    articles = sorted(combined.values(), key=lambda article: article["publishedAt"], reverse=True)
    articles.sort(key=lambda article: priority.get(article["topic"], 3))
    # Leave room for each priority topic when one publisher produces many headlines.
    counts = {}
    selected = []
    for article in articles:
        topic = article["topic"]
        if counts.get(topic, 0) < 8:
            selected.append(article)
            counts[topic] = counts.get(topic, 0) + 1
    articles = selected[:30]
    output = {"articles": articles}
    staging = target.with_suffix(".tmp")
    staging.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    staging.replace(target)
    print(f"Updated news snapshot with {len(articles)} headlines.")

if __name__ == "__main__":
    main()
