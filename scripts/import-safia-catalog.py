"""Import public Safia product facts, following categories and pagination."""

import concurrent.futures
import datetime
import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE = "https://safiabakery.uz"
CACHE = Path("/private/tmp/safia-catalog-cache")
CACHE.mkdir(exist_ok=True)


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = {}
        self.active = None
        self.text = []
        self.heading = False
        self.title = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            self.active = attrs.get("href")
            self.text = []
        if tag == "h1":
            self.heading = True

    def handle_data(self, data):
        if self.active:
            self.text.append(data)
        if self.heading:
            self.title += data

    def handle_endtag(self, tag):
        if tag == "a" and self.active:
            self.links[self.active] = " ".join(self.text).strip()
            self.active = None
        if tag == "h1":
            self.heading = False


def walk(value):
    if isinstance(value, dict):
        if {"id", "name", "price", "image"} <= value.keys():
            yield {key: value[key] for key in ("id", "name", "price", "image")}
        for child in value.values():
            yield from walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk(child)


def fetch(path):
    filename = CACHE / (re.sub(r"[^a-zA-Z0-9-]", "_", path) + ".html")
    if not filename.exists():
        response = subprocess.run(
            ["curl", "--fail", "--silent", "--show-error", "--location", "--retry", "2", "--max-time", "45", BASE + path],
            capture_output=True, text=True, check=True,
        )
        filename.write_text(response.stdout)
    html = filename.read_text()
    parser = Links()
    parser.feed(html)
    stream = "".join(json.loads(match) for match in re.findall(
        r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', html
    ))
    products = {}
    for line in stream.splitlines():
        payload = line.partition(":")[2]
        try:
            for product in walk(json.loads(payload)):
                products[product["id"]] = product
        except (ValueError, TypeError):
            continue
    return path, parser, products


def run():
    pending = {"/ru/catalog", "/uz/catalog"}
    seen = set()
    products = {}
    categories = {}
    pages = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        while pending:
            batch = sorted(pending - seen)
            pending = set()
            for path, parser, items in pool.map(fetch, batch):
                seen.add(path)
                lang = path.split("/")[1]
                category_id = parse_qs(urlparse(path).query).get("category", [None])[0]
                if category_id:
                    categories.setdefault(category_id, {"id": category_id, "name": {}})["name"][lang] = parser.title.strip()
                pages.append({"path": path, "categoryId": category_id, "count": len(items)})
                for item in items.values():
                    row = products.setdefault(item["id"], {"id": item["id"], "name": {}, "categoryIds": []})
                    row["name"][lang] = item["name"]
                    if item.get("image") and not row.get("image"):
                        row["image"] = item["image"]
                    if category_id and category_id not in row["categoryIds"]:
                        row["categoryIds"].append(category_id)
                for link in parser.links:
                    if link.startswith(f"/{lang}/catalog?") and "category=" in link and link not in seen:
                        pending.add(link.replace("&amp;", "&"))
            print(f"Fetched {len(seen)} pages, {len(products)} products, pending {len(pending)}", flush=True)
    result = {
        "source": BASE + "/ru/catalog", "retrievedOn": datetime.date.today().isoformat(),
        "categories": list(categories.values()), "products": list(products.values()), "pages": pages,
    }
    target = Path("src/safia-catalog.json")
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(f"Saved {len(products)} products in {target}")


if __name__ == "__main__":
    run()
