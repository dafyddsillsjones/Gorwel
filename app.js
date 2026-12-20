'use strict';
const $ = id => document.getElementById(id);
const archive = window.GORWEL_EDITION || {draft:true,stories:[],listening:[],poetry:[],science:[]};
let edition = archive;
let live = null;
const translations = {
  cy: {skip:'Neidio i’r cynnwys',larger:'Testun mwy',normal:'Testun arferol',week:'Yr wythnos hon',intro:'Pum stori i’w dewis o’r ffrydiau cymeradwy.',readyIntro:'Pum stori a’u ffynonellau gwreiddiol.',listen:'Gwrando',listenIntro:'Dewisiadau’r golygydd',poetry:'Barddoniaeth',poetryIntro:'Dewisiadau’r golygydd',aboutTitle:'Amdanom ni',sourceTitle:'Ffynonellau',aboutText:'Y Gorwel: Llawer o leisiau, un byd. Bwletin wythnosol o newyddion rhyngwladol a diwylliant, yn Gymraeg ac yn Saesneg. Ein nod yw ehangu’r darlun o’r byd drwy ddod â safbwyntiau amrywiol at ei gilydd, gyda phwyslais ar ddemocratiaeth, hawliau dynol, cyfiawnder cymdeithasol ac atebion adeiladol. Dolenni at y ffynonellau gwreiddiol, nid ailgyhoeddi erthyglau. Y prif olygydd sy’n dewis cynnwys pob rhifyn.',sourceNote:'Dim ond ffrydiau RSS/Atom â chaniatâd priodol sydd i’w defnyddio. Mae’r rhestr isod yn dangos ffynonellau’r rhifyn hwn.',footerNote:'Braslun preifat · Dim rhifyn wedi’i gymeradwyo',readyFooter:'Dolenni at y ffynonellau gwreiddiol.',draft:'Braslun preifat · Rhifyn heb ei gymeradwyo',issue:'Rhifyn',emptyStory:'Stori i’w dewis',emptyLinks:'Dolenni at adroddiadau i’w hychwanegu o’r ffrydiau.',emptyPodcast:'Dim pennod wedi’i dewis eto.',emptyPoetry:'Dim cerdd wedi’i dewis eto.',emptySource:'Dim ffynhonnell wedi’i dewis eto.',original:'Darllen yn y ffynhonnell'},
  en: {skip:'Skip to content',larger:'Larger text',normal:'Standard text',week:'This week',intro:'Five stories to be selected from approved feeds.',readyIntro:'Five stories and their original sources.',listen:'Listening',listenIntro:'Editor’s choices',poetry:'Poetry',poetryIntro:'Editor’s choices',aboutTitle:'About us',sourceTitle:'Sources',aboutText:'Y Gorwel: Many voices, one world. A weekly bulletin of international news and culture in Welsh and English. Our aim is to widen our view of the world by bringing different perspectives together, with an emphasis on democracy, human rights, social justice and constructive solutions. Links to original sources, not republication of articles. The editor-in-chief chooses the contents of every edition.',sourceNote:'Use only RSS or Atom feeds with appropriate permission. The list below names the sources in this edition.',footerNote:'Private draft · No approved edition',readyFooter:'Links to the original sources.',draft:'Private draft · Unapproved edition',issue:'Edition',emptyStory:'Story to be selected',emptyLinks:'Reporting links to be added from the feeds.',emptyPodcast:'No episode selected yet.',emptyPoetry:'No poem selected yet.',emptySource:'No sources selected yet.',original:'Read at source'}
};
Object.assign(translations.cy,{trial:'Rhifyn prawf preifat · Dewis golygyddol wedi’i gymeradwyo',ai:'Crynodebau â chymorth AI · Dewis a chymeradwyaeth y prif olygydd.',draftRights:'Rhagolwg lleol yn unig. Rhaid gwirio hawliau a ffynonellau cyn cyhoeddi.',sourceNote:'Dolenni dethol â llaw at y ffynonellau gwreiddiol. Nid porthiant RSS byw yw’r rhifyn hwn.',sourceAngles:'Darllen ymhellach',printPdf:'Argraffu / PDF'});
Object.assign(translations.en,{trial:'Private trial edition · Editorial selection approved',ai:'AI-assisted summaries · Selected and approved by the editor-in-chief.',draftRights:'Local preview only. Rights and sources must be checked before publication.',sourceNote:'Manually selected links to original sources. This edition is not a live RSS feed.',sourceAngles:'Further reading',printPdf:'Print / PDF'});
Object.assign(translations.cy,{science:'Gwyddoniaeth Gadarnhaol',scienceIntro:'Darganfyddiadau ac ymchwil newydd',emptyScience:'Dim stori wyddonol wedi’i dewis eto.',ai:'Erthyglau a disgrifiadau â chymorth AI · Dewis a chymeradwyaeth y prif olygydd.'});
Object.assign(translations.en,{science:'Positive Science',scienceIntro:'New discoveries and research',emptyScience:'No science story selected yet.',ai:'AI-assisted articles and descriptions · Selected and approved by the editor-in-chief.'});
Object.assign(translations.cy,{liveTitle:'Pedair prif stori',liveIntro:'Dewis awtomatig o benawdau diweddar · iaith wreiddiol y ffynhonnell',checked:'Diweddarwyd',archive:'O’r archif',archived:'Rhifyn gwreiddiol (archif)',stale:'Rhybudd: hen ddata',liveAbout:'Mae pedair prif stori yn cael eu dewis yn awtomatig yn ôl diweddaredd, tebygrwydd penawdau, amrywiaeth ffynonellau a phynciau. Nid yw tebygrwydd yn gadarnhad annibynnol. Nid oes AI na chyfieithiad awtomatig.',liveSources:'Penawdau, dyfyniadau byr trwyddedig o ddisgrifiadau’r ffrydiau a dolenni; nid erthyglau cyfan. Mae’r atodiad diwylliannol yn aros o’r rhifyn gwreiddiol.',liveFooter:'Dewis algorithmig · Disgrifiadau’r ffynonellau (nid crynodebau AI) · Atodiad: dolenni golygyddol o’r rhifyn gwreiddiol.',originalTitle:'Penawdau gwreiddiol',feeds:'ffynhonnell â data diweddar',unavailable:'Dim diweddariad awtomatig eto; dangos yr archif.',related:'Penawdau tebyg'});
Object.assign(translations.en,{liveTitle:'Four lead stories',liveIntro:'Automatic selection from recent headlines · original source language',checked:'Updated',archive:'From the archive',archived:'Original edition (archive)',stale:'Warning: older data',liveAbout:'Four lead stories are selected automatically using recency, headline similarity, diversity of sources and topics. Similarity does not establish independent confirmation. No AI or machine translation is used.',liveSources:'Original headlines, short licensed feed excerpts and links, not full articles. The cultural supplement remains from the original edition.',liveFooter:'Algorithmic selection · Source descriptions (not AI summaries) · Supplement: editorial links from the original edition.',originalTitle:'Original headlines',feeds:'sources with recent data',unavailable:'No automatic update yet; showing archive.',related:'Similar headlines'});
Object.assign(translations.cy,{excerptLabel:'O ddisgrifiad y ffynhonnell'});
Object.assign(translations.en,{excerptLabel:'From the source description'});
let lang='cy', large=false;
try{if(['cy','en'].includes(localStorage.getItem('gorwel-language')))lang=localStorage.getItem('gorwel-language');large=localStorage.getItem('gorwel-large')==='true'}catch{}
function node(tag,className,text){let n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n}
function urlSafe(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
function link(title,url){const valid=urlSafe(url);if(!valid)return node('span','',title);let a=node('a','',title);a.href=valid;a.target='_blank';a.rel='noopener noreferrer';return a}
function localText(value){return typeof value==='string'?value:(value?.[lang]||value?.cy||value?.en||'')}
function issueDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value||'';return new Intl.DateTimeFormat(lang==='cy'?'cy-GB':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'))}
function render(){
 const t=translations[lang];document.documentElement.lang=lang;document.documentElement.classList.toggle('large-type',large);
 document.querySelectorAll('[data-t]').forEach(el=>{let key=el.dataset.t;if(t[key])el.textContent=t[key]});
 $('lang-cy').setAttribute('aria-pressed',String(lang==='cy'));$('lang-en').setAttribute('aria-pressed',String(lang==='en'));
 $('type-toggle').textContent=large?t.normal:t.larger;$('type-toggle').setAttribute('aria-pressed',String(large));
 $('edition-label').textContent=live?(t.checked+' · '+new Intl.DateTimeFormat(lang==='cy'?'cy-GB':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Pacific/Auckland'}).format(new Date(live.updated))+' NZ'):t.archived+' · '+issueDate(archive.date);
 $('news-heading').textContent=t.liveTitle;
 const stale=live&&Date.now()-Date.parse(live.updated)>36*3600*1000;
 $('intro').textContent=live?[t.liveIntro,live.sourceCount+'/'+live.configuredCount+' '+t.feeds,stale?t.stale:''].filter(Boolean).join(' · '):t.unavailable;
 document.querySelector('[data-t="aboutText"]').textContent=t.liveAbout;
 document.querySelector('[data-t="sourceNote"]').textContent=t.liveSources;
 for(const id of ['listen-heading','poetry-heading','science-heading']){
  const h=$(id);h.textContent+=' · '+t.archive;
 }
 const container=$('stories');container.replaceChildren();
 const stories=edition.stories?.length?edition.stories.slice(0,4):Array.from({length:4},()=>null);
 const uniqueSources=new Map();
 stories.forEach((story,i)=>{
   const article=node('article','story'+(story?'':' draft-slot'));
   const copy=node('div','story-copy'),content=node('div','story-content');
   copy.append(node('span','story-number',String(i+1)),content);
   if(story?.category)content.append(node('p','story-category',localText(story.category)));
   const heading=node('h3','',story?localText(story.title):t.emptyStory);
   if(story?.lang) heading.lang=story.lang;
   content.append(heading);
   if(story){
      if(story.note&&localText(story.note)){const prose=node('div','article-prose');if(live)prose.lang=story.lang||'en';for(const para of localText(story.note).split(/\n\s*\n/).filter(x=>x.trim()))prose.append(node('p','',para));content.append(prose);if(live&&story.notePublisher)content.append(node('p','source-date',t.excerptLabel+' · '+story.notePublisher));}
      if(story.links?.length)content.append(node('p','source-heading',live?t.originalTitle:t.sourceAngles));
      const ul=node('ul','source-links');
      for(const src of story.links||[]){
        const li=node('li');const a=link(src.label?localText(src.label):src.title||src.publisher,src.url);if(src.lang&&!src.label)a.lang=src.lang;li.append(node('span','source-name',src.publisher||''),a);const meta=[src.lang?.toUpperCase(),src.date?issueDate(src.date.slice(0,10)):''].filter(Boolean).join(' · ');if(meta)li.append(node('span','source-date',[meta,src.author].filter(Boolean).join(' · ')));if(src.policy&&src.license){const credit=link(src.license,src.policy);credit.className='source-date';li.append(credit)}ul.append(li);
        if(src.publisher&&urlSafe(src.url))uniqueSources.set(src.publisher,src.url);
      }
      content.append(ul);
   }else content.append(node('p','empty-label',t.emptyLinks));
   article.append(copy);container.append(article);
 });
 for(const [key,target,empty] of [['listening','listening',t.emptyPodcast],['poetry','poems',t.emptyPoetry],['science','science',t.emptyScience]]){
   const box=$(target);box.replaceChildren();
   if(!edition[key]?.length){box.append(node('p','empty-label',empty));continue}
   for(const item of edition[key]){const entry=node('article','listing');const a=link(localText(item.label)||localText(item.title)||item.publisher,item.url);if(item.lang&&!item.label)a.lang=item.lang;entry.append(a);let meta=[item.publisher,localText(item.region),item.lang?.toUpperCase(),item.date?issueDate(item.date.slice(0,10)):''].filter(Boolean).join(' · ');if(meta)entry.append(node('p','',meta));if(localText(item.summary))entry.append(node('p','listing-summary',localText(item.summary)));if(item.publisher&&urlSafe(item.url))uniqueSources.set(item.publisher,item.url);box.append(entry)}
 }
 const list=$('other-sources');list.replaceChildren();
 if(!uniqueSources.size)list.append(node('li','',t.emptySource));else for(const [name,url] of uniqueSources){const li=node('li');li.append(link(name,url));list.append(li)}
 document.querySelector('.footer-note').textContent=live?t.liveFooter:t.unavailable;
}
function setLanguage(value){lang=value;try{localStorage.setItem('gorwel-language',lang)}catch{}render()}
$('lang-cy').addEventListener('click',()=>setLanguage('cy'));$('lang-en').addEventListener('click',()=>setLanguage('en'));
$('print-pdf').addEventListener('click',()=>window.print());
$('type-toggle').addEventListener('click',()=>{large=!large;try{localStorage.setItem('gorwel-large',String(large))}catch{}render()});
for(const a of document.querySelectorAll('.footer-links a'))a.addEventListener('click',()=>{const target=document.querySelector(a.getAttribute('href'));if(target)target.open=true});
render();

async function fetchLive(){
 const raw='https://raw.githubusercontent.com/dafyddsillsjones/Gorwel/main/live.json';
 const candidates=location.protocol==='file:'?[]:[raw,'./live.json'];
 let newest=null;
 await Promise.all(candidates.map(async url=>{
  try{
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),8000);
   try{
    const r=await fetch(url+'?t='+Math.floor(Date.now()/300000),{cache:'no-store',signal:controller.signal});
    if(!r.ok)return;
    const d=await r.json();
    if(d.schemaVersion!==2||!Number.isFinite(Date.parse(d.updated))||!Array.isArray(d.stories)||d.stories.length!==4||!d.stories.every(s=>typeof s.title==='string'&&typeof s.note==='string'&&s.note.trim()&&s.links?.length))return;
    if(!newest||Date.parse(d.updated)>Date.parse(newest.updated))newest=d;
   }finally{clearTimeout(timer)}
  }catch{}
 }));
 if(newest){live=newest;edition={...archive,stories:live.stories};render()}
}
fetchLive();
setInterval(fetchLive,15*60*1000);
