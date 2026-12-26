'use strict';
const $=id=>document.getElementById(id);
const archive=window.GORWEL_EDITION||{};
let edition=window.GORWEL_SEED;
function node(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n}
function text(v){return typeof v==='string'?v:v?.en||''}
function link(label,url){const a=node('a','',label);try{const u=new URL(url);if(u.protocol==='https:'||u.protocol==='http:'){a.href=u.href;a.target='_blank';a.rel='noopener noreferrer'}}catch{}return a}
function valid(d){return d?.schemaVersion===3&&Number.isFinite(Date.parse(d.updated))&&Array.isArray(d.stories)&&d.stories.length===5&&d.stories.filter(s=>s?.nz===true&&s.uk!==true).length===1&&d.stories.filter(s=>s?.nz===false&&s.uk===true).length===1&&d.stories.filter(s=>s?.nz===false&&s.uk!==true).length===3&&d.stories.every(s=>typeof s.title==='string'&&s.sections?.length===3&&s.sections.every(x=>typeof x.text==='string'&&x.text.length>30)&&s.links?.length>=3&&new Set(s.links.map(x=>x.publisher)).size>=3&&s.links.every(x=>x.url&&x.publisher))}
function date(v){return new Intl.DateTimeFormat('en-NZ',{dateStyle:'long',timeZone:'Pacific/Auckland'}).format(new Date(v))}
function render(){
 if(!valid(edition))return;
 $('edition-label').textContent='Edition · '+date(edition.updated);
 $('intro').textContent='One Aotearoa New Zealand story · One British story · Three rest-of-world stories'+(Date.now()-Date.parse(edition.updated)>10*86400000?' · Last available edition (not current)':'');
 const box=$('stories');box.replaceChildren();const sources=new Map();
 edition.stories.forEach((s,i)=>{
  const article=node('article','story'),copy=node('div','story-copy'),content=node('div','story-content');
  copy.append(node('span','story-number',String(i+1)),content);content.append(node('p','story-category',s.nz?'AOTEAROA NEW ZEALAND · '+s.category:s.uk?'BRITAIN · '+s.category:s.category),node('h3','',s.title));
  content.append(node('p','source-date','Story edition · '+date(s.published||edition.updated)));
  const prose=node('div','article-prose');
  if(s.image&&/^images\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|gif|webp)$/.test(s.image.file)&&s.image.credit&&s.image.source){
    const i=s.image,fig=node('figure','story-figure'),img=node('img','story-image'),cap=node('figcaption','');
    img.alt=i.alt||i.caption||'Illustration accompanying the story';img.loading='lazy';img.decoding='async';
    img.src=i.file;img.addEventListener('error',()=>{if(!img.dataset.retried&&location.protocol!=='file:'){img.dataset.retried='1';img.src='https://raw.githubusercontent.com/dafyddsillsjones/Gorwel/main/'+i.file}else fig.hidden=true});
    const a=link('',i.source);a.append(img);fig.append(a);
    cap.append(node('span','image-caption',i.caption||''),node('span','image-credit',i.credit+' · '),link(i.license||'Image rights',i.licenseUrl),node('span','',' · '),link('Image source',i.source));
    if(i.original){cap.append(node('span','',' · '),link('Original',i.original))}
    fig.append(cap);prose.append(fig);
  }
  for(const sec of s.sections){prose.append(node('h4','subheading',sec.heading));for(const line of sec.text.split(/\n\s*\n/))prose.append(node('p','',line))}
  content.append(prose,node('p','source-heading','Read the original sources'));
  const ul=node('ul','source-links');
  s.links.forEach(src=>{const li=node('li');li.append(node('span','source-name',src.publisher),link(src.title,src.url));if(src.date)li.append(node('span','source-date',src.date));ul.append(li);sources.set(src.publisher,src.url)});content.append(ul);article.append(copy);box.append(article)
 });
 for(const [key,id] of [['listening','listening'],['poetry','poems'],['science','science']]){
  const box=$(id);box.replaceChildren();
  for(const item of archive[key]||[]){if(key==='listening'&&String(item.lang||'').toLowerCase()!=='en')continue;if(key==='poetry'&&/llenyddiaeth cymru|literature wales/i.test(item.publisher||''))continue;const a=node('article','listing');a.append(link(text(item.label)||text(item.title)||item.publisher,item.url),node('p','',item.publisher||''));if(text(item.summary))a.append(node('p','listing-summary',text(item.summary)));box.append(a)}
 }
 $('other-sources').replaceChildren(...[...sources].map(([n,u])=>{const li=node('li');li.append(link(n,u));return li}));
 document.querySelector('[data-t="aboutText"]').textContent='Y Gorwel compares coverage of the same issue by three or more distinct sources. One story concerns Aotearoa New Zealand, one Britain and three the rest of the world. Each edition separates reported events, perspectives and unresolved questions. Automated editions are AI-assisted and may contain errors.';
 document.querySelector('[data-t="sourceNote"]').textContent='Original reporting and analysis are linked. The cultural supplement is from the original edition.';
 document.querySelector('.footer-note').textContent=(edition.mode==='seed'?'AI-assisted editorial edition':'AI-assisted automated edition')+' · Original sources linked · Cultural supplement from the original edition.';
}
$('print-pdf').addEventListener('click',()=>window.print());
let large=false;$('type-toggle').addEventListener('click',()=>{large=!large;document.documentElement.classList.toggle('large-type',large);$('type-toggle').textContent=large?'Standard text':'Larger text'});
const scienceSection=$('science').closest('section');
const listeningSection=$('listening').closest('section');
scienceSection.parentElement.prepend(scienceSection);
scienceSection.style.marginTop='0';
listeningSection.style.marginTop='1.5rem';
render();
async function refresh(){
 if(location.protocol==='file:')return;
 const paths=['https://raw.githubusercontent.com/dafyddsillsjones/Gorwel/main/live.json','./live.json'];
 await Promise.all(paths.map(async url=>{try{const r=await fetch(url+'?t='+Math.floor(Date.now()/300000),{cache:'no-store'});if(!r.ok)return;const d=await r.json();if(valid(d)&&Date.parse(d.updated)>Date.parse(edition.updated)){edition=d;render()}}catch{}}));
}
refresh();setInterval(refresh,15*60000);
