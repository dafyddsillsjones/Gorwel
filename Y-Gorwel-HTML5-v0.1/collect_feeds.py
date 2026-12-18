#!/usr/bin/env python3
"""Local editorial tool. Fetch only feeds explicitly approved in feeds.json.
Output metadata only: no article content, article-page requests, images or AI.
"""
import argparse
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import sys
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent

def localname(tag):
    return tag.rsplit('}',1)[-1].lower()

def find(node, name):
    return next((x for x in node if localname(x.tag)==name), None)

def text(node, *names):
    for name in names:
        child=find(node,name)
        if child is not None:
            value=''.join(child.itertext()).strip()
            if value: return re.sub(r'\s+',' ',html.unescape(value))
    return ''

def date(value):
    if not value: return ''
    try:
        parsed=email.utils.parsedate_to_datetime(value)
    except (ValueError, TypeError):
        try: parsed=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
        except ValueError: return ''
    if parsed.tzinfo is None: parsed=parsed.replace(tzinfo=dt.timezone.utc)
    return parsed.astimezone(dt.timezone.utc).isoformat()

def safe_url(value):
    try:
        u=urllib.parse.urlparse(value)
        return value if u.scheme in ('http','https') and u.netloc and not u.username and not u.password else ''
    except ValueError: return ''

def parse(xml, source):
    root=ET.fromstring(xml)
    if localname(root.tag) not in ('rss','feed','rdf'): raise ValueError('Not an RSS/Atom XML feed')
    articles=[]
    for item in root.iter():
        if localname(item.tag) not in ('item','entry'): continue
        title=text(item,'title')
        link=''
        for child in item:
            if localname(child.tag)=='link':
                if child.get('rel','alternate')=='alternate':
                    link=child.get('href') or (child.text or '').strip()
                    if link: break
        link=safe_url(urllib.parse.urljoin(source['url'],link)) if link else ''
        author=text(item,'creator')
        if not author:
            for child in item:
                if localname(child.tag)=='author':
                    author=text(child,'name') or (child.text or '').strip()
                    if author:break
        if title and link:
            articles.append({'title':title,'url':link,'author':author,'date':date(text(item,'published','pubdate','date','updated')),'publisher':source['publisher'],'lang':source.get('lang',''),'region':source.get('region',''),'feed':source['url'],'permission':source.get('permission','')})
    return articles

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--config',type=pathlib.Path,default=ROOT/'feeds.json')
    ap.add_argument('--out',type=pathlib.Path,default=ROOT/'candidates.json')
    args=ap.parse_args()
    config=json.loads(args.config.read_text(encoding='utf-8'))
    approved=[s for s in config['feeds'] if s.get('approved') is True]
    if not approved:
        print('No feeds approved. Review feeds.json and explicitly set approved:true only when permission is checked. No file was written.')
        return
    result={'collectedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'articles':[],'failures':[]}
    seen=set()
    for source in approved:
        try:
            if not safe_url(source['url']): raise ValueError('Invalid feed URL')
            req=urllib.request.Request(source['url'],headers={'User-Agent':'Y-Gorwel-local-editor/0.1','Accept':'application/rss+xml, application/atom+xml, application/xml, text/xml'})
            with urllib.request.urlopen(req,timeout=15) as response:
                payload=response.read(4_000_001)
            if len(payload)>4_000_000: raise ValueError('Feed too large')
            articles=parse(payload,source)
            for article in articles[:30]:
                if article['url'] not in seen:result['articles'].append(article);seen.add(article['url'])
            print(f"{source['publisher']}: {len(articles)} items")
        except Exception as exc:
            result['failures'].append({'publisher':source['publisher'],'error':str(exc)})
            print(f"{source['publisher']}: {exc}",file=sys.stderr)
    result['articles'].sort(key=lambda a:a['date'],reverse=True)
    args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f"Saved {len(result['articles'])} candidates to {args.out}. No publication.")
if __name__=='__main__':main()
