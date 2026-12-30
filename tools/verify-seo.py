"""Audit unrendered HTML. Run locally, or add --live for the GitHub Pages deployment."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import urldefrag, urljoin, urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://iphsiibl.github.io/changsheng/'
TOPIC = re.compile(r'topics/[a-z0-9-]+/')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path, live):
    if not live:
        file = ROOT / path
        return (file if path == 'sitemap.xml' else file / 'index.html').read_text('utf-8-sig')
    url = SITE + path
    req = Request(url, headers={'User-Agent': 'Changsheng-SEO-Check/1.0'})
    for attempt in range(4):
        try:
            with urlopen(req, timeout=18) as response:
                require(response.status == 200 and response.url == url, 'not a direct 200 response')
                require('noindex' not in response.headers.get('X-Robots-Tag', '').lower(), 'X-Robots-Tag noindex')
                if path != 'sitemap.xml':
                    require(response.headers.get_content_type() == 'text/html', 'not HTML')
                return response.read().decode('utf-8-sig')
        except (OSError, HTTPException) as err:
            if attempt == 3 or (isinstance(err, HTTPError) and err.code < 500 and err.code not in (408, 429)):
                raise
            time.sleep(2 ** attempt)


def clean(s):
    return ' '.join(s.split())


class Page(HTMLParser):
    """Collect visible text, crawlable links and head metadata without executing scripts."""
    void = set('area base br col embed hr img input link meta param source track wbr'.split())

    def __init__(self, url, html):
        super().__init__()
        self.url = self.base = url
        self.stack = []
        self.fields = defaultdict(list)
        self.links, self.text, self.schemas, self.anchors = [], [], [], []
        self.in_schema = self.in_link = False
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        hidden = ('hidden' in a or tag in ('template', 'style', 'noscript')
                  or bool(self.stack and self.stack[-1][1]))
        if tag not in self.void:
            self.stack.append((tag, hidden))
        if hidden:
            return
        rel = a.get('rel', '').lower().split()
        if tag == 'base' and a.get('href'):
            self.base = urljoin(self.url, a['href'])
        elif tag == 'link' and 'canonical' in rel:
            self.fields['canonical'].append(a.get('href', ''))
        elif tag == 'meta':
            key = (a.get('property') or a.get('name', '')).lower()
            self.fields[key].append(a.get('content', ''))
        elif tag in ('title', 'h1') and not any(t == 'svg' for t, _ in self.stack):
            self.fields[tag].append('')
        elif tag == 'script':
            self.in_schema = a.get('type', '').lower().split(';')[0] == 'application/ld+json'
            if self.in_schema:
                self.schemas.append('')
        elif tag == 'a' and a.get('href'):
            self.in_link = True
            url = urljoin(self.base, a['href'])
            self.anchors.append([url, ''])
            if 'nofollow' not in rel:
                self.links.append(url)

    def handle_endtag(self, tag):
        if tag == 'script':
            self.in_schema = False
        if tag == 'a':
            self.in_link = False
        for n in reversed(range(len(self.stack))):
            if self.stack[n][0] == tag:
                del self.stack[n:]
                break

    def handle_data(self, text):
        if not self.stack or self.stack[-1][1]:
            return
        tags = {tag for tag, _ in self.stack}
        if 'script' in tags:
            if self.in_schema:
                self.schemas[-1] += text
            return
        if 'svg' in tags:
            return
        if 'body' in tags:
            self.text.append(text)
        if self.in_link:
            self.anchors[-1][1] += text
        for name in ('title', 'h1'):
            if name in tags:
                self.fields[name][-1] += text

    def one(self, key):
        values = self.fields[key]
        require(len(values) == 1 and clean(values[0]), f'expected one nonempty {key}, got {values}')
        return clean(values[0])

    def check(self, item):
        for key in ('title', 'description', 'h1', 'og:title', 'og:type', 'og:description'):
            self.one(key)
        for key in ('canonical', 'og:url'):
            require(self.one(key) == self.url, f'{key} does not match {self.url}')
        image = urlsplit(self.one('og:image'))
        require(image.scheme == 'https' and image.netloc, 'og:image must use an absolute HTTPS URL')
        directives = ' '.join(self.fields['robots'] + self.fields['googlebot']).lower()
        require(not re.search(r'\b(noindex|nofollow|none)\b', directives), 'indexing or following disabled')
        nodes = []
        for block in self.schemas:
            obj = json.loads(block)
            nodes.extend(obj if isinstance(obj, list) else [obj])
        require(nodes and all(isinstance(n, dict) for n in nodes), 'invalid or missing JSON-LD')
        require(any('schema.org' in str(n.get('@context', '')) for n in nodes), 'missing schema.org context')
        nodes += [entry for n in nodes for entry in n.get('@graph', [])]
        require(any(n.get('@type') for n in nodes), 'missing JSON-LD type')
        require(any(urldefrag(str(n.get(key, ''))).url == self.url for n in nodes
                    for key in ('@id', 'url', 'mainEntityOfPage')), 'JSON-LD missing the page URL')
        if item:
            body = clean(''.join(self.text))
            for key in ('summary', 'evidence', 'advice'):
                require(clean(item[key]) in body, f'missing or changed {key}')
            anchors = {(url, clean(label)) for url, label in self.anchors}
            for label, url in item['refs']:
                require((url, clean(label)) in anchors, f'missing citation {url}')


def audit(live, workers):
    items = {}
    for source in (ROOT / 'data').glob('*.json'):
        for item in json.loads(source.read_text('utf-8-sig')):
            slug = item['id']
            require(re.fullmatch('[a-z0-9-]+', slug) and slug not in items, f'invalid or duplicate ID {slug}')
            items[slug] = item
    require(items, 'no source records')
    tree = ET.fromstring(read('sitemap.xml', live))
    require(tree.tag == '{http://www.sitemaps.org/schemas/sitemap/0.9}urlset', 'bad sitemap root')
    urls = [n.findtext('{*}loc', '').strip() for n in tree.findall('{*}url')]
    require(len(set(urls)) == len(urls), 'duplicate sitemap URL')
    require(all(url.startswith(SITE) for url in urls), 'sitemap URL outside site')
    paths = {url[len(SITE):] for url in urls}
    topics = {p for p in paths if TOPIC.fullmatch(p)}
    methods = {f'methods/{slug}/': item for slug, item in items.items()}
    expected = {'', 'guide/', 'sources/', 'about/'} | topics | methods.keys()
    require(len(topics) == len({m['category'] for m in items.values()}), 'unexpected number of topics')
    require(paths == expected, f'unexpected or missing sitemap paths {sorted(paths ^ expected)}')
    errors, graph, seen = [], {}, defaultdict(dict)

    def visit(path):
        try:
            page = Page(SITE + path, read(path, live))
            page.check(methods.get(path))
            return path, page
        except (ValueError, OSError, HTTPException) as err:
            return path, str(err)

    with ThreadPoolExecutor(max_workers=workers) as pool:
        for path, result in pool.map(visit, sorted(paths)):
            if isinstance(result, str):
                errors.append(f'{path or "/"}: {result}')
                continue
            for key in ('title', 'description', 'og:title', 'og:description'):
                value = result.one(key)
                if value in seen[key]:
                    errors.append(f'{path}: duplicate {key} with {seen[key][value] or "/"}')
                seen[key][value] = path
            graph[path] = set()
            for url in result.links:
                target = urldefrag(url).url
                if target.startswith(SITE):
                    graph[path].add(target[len(SITE):].removesuffix('index.html'))
    reached, pending = set(), ['']
    while pending:
        path = pending.pop()
        if path not in reached:
            reached.add(path)
            pending.extend(graph.get(path, ()))
    if paths - reached:
        errors.append(f'not reachable via static anchors: {sorted(paths - reached)}')
    require(not errors, '\n'.join(errors))
    print(f'PASS {"live" if live else "local"}: {len(paths)} sitemap URLs, {len(topics)} topics, '
          f'{len(items)} articles, {sum(len(m["refs"]) for m in items.values())} citation links')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true', help=f'fetch from {SITE} instead of local files')
    parser.add_argument('--workers', type=int, choices=range(1, 9), default=4)
    args = parser.parse_args()
    try:
        audit(args.live, args.workers)
    except (OSError, ValueError, HTTPException, ET.ParseError) as exc:
        parser.exit(1, f'SEO audit failed: {exc}\n')
