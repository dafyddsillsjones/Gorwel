"""Select original headline links and licensed publisher excerpts, without AI."""
import concurrent.futures as cf
import datetime as dt
import email.utils
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UTC = dt.timezone.utc
NOW = dt.datetime.now(UTC)
SOURCES = [
    ("Global Voices", "https://globalvoices.org/feed/", "https://globalvoices.org/about/global-voices-attribution-policy/", "CC BY 3.0"),
    ("Inter Press Service", "https://www.ipsnews.net/feed/", "https://www.ipsnews.net/rss-feeds/", "RSS"),
    ("360info", "https://360info.org/feed/", "https://360info.org/about-us/terms-of-use/", "CC BY 4.0"),
    ("Our World in Data", "https://ourworldindata.org/atom.xml", "https://ourworldindata.org/faqs", "CC BY"),
    ("African Arguments", "https://africanarguments.org/feed/", "https://africanarguments.org/terms-conditions/", "CC BY-NC-SA 4.0"),
]
TOPICS = [
    ("Hinsawdd a natur", "Climate & nature", "climate carbon water forest biodiversity pollution energy ocean flood drought wildlife el niño environment emissions"),
    ("Hawliau a chymdeithas", "Rights & society", "rights women gender inequality justice community communities migrants refugee education health equality workers social"),
    ("Democratiaeth a'r byd", "Democracy & world", "election democracy war peace government politics conflict diplomacy protest political policy international"),
    ("Gwyddoniaeth a data", "Science & data", "science research data technology medicine study discovery evidence cyberattacks statistics"),
    ("Diwylliant a chymuned", "Culture & community", "culture music art film language literature heritage carnival indigenous"),
]
STOP = set("the a an of to in for on is are was be and or how what why with from by at as it its this that their his her they more new year years world can will has have not you your".split())
SOLUTIONS = set("solutions solution prevent progress improve improving community communities access protect protecting reduce reducing recovery train trains renewable rights sustainable".split())

def strip(v):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', '', v or '')).split())

def date(v):
    try:
        d = email.utils.parsedate_to_datetime(v)
    except (ValueError, TypeError):
        try: d = dt.datetime.fromisoformat(v.replace('Z', '+00:00'))
        except (ValueError, AttributeError): return None
    return d.replace(tzinfo=d.tzinfo or UTC).astimezone(UTC)

def child(e, *names):
    for c in e:
        if c.tag.rsplit('}', 1)[-1] in names:
            return strip(''.join(c.itertext()))
    return ''

def source_excerpt(el, license_name):
    # IPS grants headline reuse, not automatic excerpt republication.
    if license_name == 'RSS': return ''
    value=child(el,'description','summary')
    value=re.split(r'\s+(?:\[?…\]?|\[?\.\.\.\]?|The post |Read more|Continue reading)',value,maxsplit=1)[0].strip()
    if len(value.split())<12:return ''
    # Retain the original wording; never generate a claim or imply a paraphrase.
    if len(value.split())<=55:return value
    sentences=re.split(r'(?<=[.!?])\s+(?=[A-Z“"])',value)
    chosen=[]
    for sentence in sentences:
        if len((' '.join(chosen+[sentence])).split())>55:break
        chosen.append(sentence)
        if len(chosen)>=2:break
    return ' '.join(chosen) if chosen and len(' '.join(chosen).split())>=12 else ''

def fetch(source):
    name, url, policy, license_name = source
    try:
        req=urllib.request.Request(url, headers={'User-Agent':'Gorwel/1.0 (noncommercial headline links)'})
        with urllib.request.urlopen(req, timeout=20) as response:
            body=response.read(5_000_001)
        if len(body)>5_000_000: raise ValueError('feed too large')
        root=ET.fromstring(body)
        entries=[]
        for el in root.iter():
            if el.tag.rsplit('}',1)[-1] not in ('entry','item'): continue
            title=child(el,'title')
            timestamp=date(child(el,'pubDate','published','date','updated'))
            link=''
            for c in el:
                if c.tag.rsplit('}',1)[-1]=='link' and c.get('rel','alternate')=='alternate':
                    link=c.get('href') or (c.text or '').strip(); break
            author=child(el,'creator')
            if not author:
                for c in el:
                    if c.tag.rsplit('}',1)[-1]=='author':
                        author=child(c,'name') or strip(c.text);break
            if not title or not timestamp or not link.startswith('https://') or not 0 <= (NOW-timestamp).total_seconds()/86400 <= 14:
                continue
            # Attribute licensed material; if author is missing, use publisher only for expressly permitted RSS.
            if not author and license_name!='RSS': continue
            words=set(re.findall(r"[\w'-]+",title.lower()))-STOP
            if len(words)<3: continue
            topic=max(range(len(TOPICS)),key=lambda n:len(words&set(TOPICS[n][2].split())))
            if not words&set(TOPICS[topic][2].split()): topic=-1
            excerpt=source_excerpt(el,license_name)
            entries.append(dict(_excerpt=excerpt,title=title,url=link,publisher=name,author=author,license=license_name,policy=policy,date=timestamp.isoformat(),lang='en',_words=words,_topic=topic))
        print(f'{name}: {len(entries)} recent usable links',flush=True)
        return name, entries, None
    except Exception as exc:
        print(f'{name}: {exc}',file=sys.stderr,flush=True)
        return name, [], str(exc)

def related(a,b):
    shared=a['_words'] & b['_words']
    return a['publisher'] != b['publisher'] and len(shared)>=3 and len(shared)/max(1,min(len(a['_words']),len(b['_words'])))>=.45

def public(e):
    return {k:v for k,v in e.items() if not k.startswith('_')}

def select(entries):
    unique={}
    for e in entries: unique.setdefault(e['url'],e)
    entries=list(unique.values())
    def score(e):
        age=(NOW-dt.datetime.fromisoformat(e['date'])).total_seconds()/86400
        overlap={x['publisher'] for x in entries if related(e,x)}
        return max(0,14-age)*1.2+min(3,len(overlap))*5+min(3,len(e['_words']&SOLUTIONS))*1.6
    selected=[]; used=set(); pubs=set(); topics=set()
    while len(selected)<4:
        candidates=[e for e in entries if e['url'] not in used]
        leads=[e for e in candidates if e['_excerpt']]
        if not leads:break
        def rank(e):
            return score(e)+(10 if e['publisher'] not in pubs else 0)+(5 if e['_topic'] not in topics and e['_topic']!=-1 else 0)
        lead=max(leads,key=rank)
        alternatives=sorted([x for x in candidates if related(lead,x)],key=score,reverse=True)
        links=[lead]; sources={lead['publisher']}
        for x in alternatives:
            if len(links)>=3:break
            if x['publisher'] not in sources:links.append(x);sources.add(x['publisher'])
        used.update(x['url'] for x in links);pubs.update(sources);topics.add(lead['_topic'])
        cy,en,_=TOPICS[lead['_topic']] if lead['_topic']!=-1 else ('Newyddion y byd','World news','')
        selected.append({'category':{'cy':cy,'en':en},'title':lead['title'],'lang':lead['lang'],'note':lead['_excerpt'],'notePublisher':lead['publisher'],'links':[public(x) for x in links]})
    return selected

def main():
    with cf.ThreadPoolExecutor(max_workers=5) as pool: results=list(pool.map(fetch,SOURCES))
    entries=[e for _,es,_ in results for e in es]
    stories=select(entries)
    ok=sum(bool(es) for _,es,_ in results)
    if len(stories)<4 or ok<2:
        raise SystemExit('Insufficient fresh sources; preserved last edition.')
    data={'schemaVersion':2,'updated':NOW.isoformat(timespec='seconds'),'stories':stories,'sourceCount':ok,'configuredCount':len(SOURCES),'unavailable':[n for n,es,_ in results if not es]}
    path=ROOT/'live.json'
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    tmp.replace(path)
    print('Selected',len(stories),'stories from',ok,'sources')
if __name__=='__main__':main()
