'use strict';
const $ = id => document.getElementById(id);
const edition = window.GORWEL_EDITION || {draft:true,stories:[],listening:[],poetry:[]};
const translations = {
  cy: {skip:'Neidio i’r cynnwys',larger:'Testun mwy',normal:'Testun arferol',week:'Yr wythnos hon',intro:'Pum stori i’w dewis o’r ffrydiau cymeradwy.',readyIntro:'Pum stori a’u ffynonellau gwreiddiol.',listen:'Gwrando',listenIntro:'Dewisiadau’r golygydd',poetry:'Barddoniaeth',poetryIntro:'Dewisiadau’r golygydd',aboutTitle:'Amdanom ni',sourceTitle:'Ffynonellau',aboutText:'Y Gorwel: Llawer o leisiau, un byd. Bwletin wythnosol o newyddiaduraeth ryngwladol a diwylliant. Dolenni at y ffynonellau gwreiddiol, nid ailgyhoeddi erthyglau. Y prif olygydd sy’n dewis cynnwys pob rhifyn.',sourceNote:'Dim ond ffrydiau RSS/Atom â chaniatâd priodol sydd i’w defnyddio. Mae’r rhestr isod yn dangos ffynonellau’r rhifyn hwn.',footerNote:'Braslun preifat · Dim rhifyn wedi’i gymeradwyo',readyFooter:'Dolenni at y ffynonellau gwreiddiol.',draft:'Braslun preifat · Rhifyn heb ei gymeradwyo',issue:'Rhifyn',emptyStory:'Stori i’w dewis',emptyLinks:'Dolenni at adroddiadau i’w hychwanegu o’r ffrydiau.',emptyPodcast:'Dim pennod wedi’i dewis eto.',emptyPoetry:'Dim cerdd wedi’i dewis eto.',emptySource:'Dim ffynhonnell wedi’i dewis eto.',original:'Darllen yn y ffynhonnell'},
  en: {skip:'Skip to content',larger:'Larger text',normal:'Standard text',week:'This week',intro:'Five stories to be selected from approved feeds.',readyIntro:'Five stories and their original sources.',listen:'Listening',listenIntro:'Editor’s choices',poetry:'Poetry',poetryIntro:'Editor’s choices',aboutTitle:'About us',sourceTitle:'Sources',aboutText:'Y Gorwel: Many voices, one world. A weekly bulletin of international journalism and culture. Links to original sources, not republication of articles. The editor-in-chief chooses the contents of every edition.',sourceNote:'Use only RSS or Atom feeds with appropriate permission. The list below names the sources in this edition.',footerNote:'Private draft · No approved edition',readyFooter:'Links to the original sources.',draft:'Private draft · Unapproved edition',issue:'Edition',emptyStory:'Story to be selected',emptyLinks:'Reporting links to be added from the feeds.',emptyPodcast:'No episode selected yet.',emptyPoetry:'No poem selected yet.',emptySource:'No sources selected yet.',original:'Read at source'}
};
let lang='cy', large=false;
try{if(['cy','en'].includes(localStorage.getItem('gorwel-language')))lang=localStorage.getItem('gorwel-language');large=localStorage.getItem('gorwel-large')==='true'}catch{}
function node(tag,className,text){let n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n}
function urlSafe(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
function link(title,url){const valid=urlSafe(url);if(!valid)return node('span','',title);let a=node('a','',title);a.href=valid;a.target='_blank';a.rel='noopener noreferrer';return a}
function localText(value){return typeof value==='string'?value:(value?.[lang]||value?.cy||value?.en||'')}
function render(){
 const t=translations[lang];document.documentElement.lang=lang;document.documentElement.classList.toggle('large-type',large);
 document.querySelectorAll('[data-t]').forEach(el=>{let key=el.dataset.t;if(t[key])el.textContent=t[key]});
 $('lang-cy').setAttribute('aria-pressed',String(lang==='cy'));$('lang-en').setAttribute('aria-pressed',String(lang==='en'));
 $('type-toggle').textContent=large?t.normal:t.larger;$('type-toggle').setAttribute('aria-pressed',String(large));
 $('edition-label').textContent=edition.draft?t.draft:t.issue+(edition.date?' · '+edition.date:'');
 $('intro').textContent=edition.stories?.length?t.readyIntro:t.intro;
 const container=$('stories');container.replaceChildren();
 const stories=edition.stories?.length?edition.stories.slice(0,5):Array.from({length:5},()=>null);
 const uniqueSources=new Map();
 stories.forEach((story,i)=>{
   const article=node('article','story'+(story?'':' draft-slot'));
   const copy=node('div','story-copy'),content=node('div','story-content');
   copy.append(node('span','story-number',String(i+1)),content);
   content.append(node('h3','',story?localText(story.title):t.emptyStory));
   if(story){
      if(story.note&&localText(story.note))content.append(node('p','',localText(story.note)));
      const ul=node('ul','source-links');
      for(const src of story.links||[]){
        const li=node('li');const a=link(src.title||src.publisher,src.url);if(src.lang)a.lang=src.lang;li.append(node('span','source-name',src.publisher||''),a);if(src.date)li.append(node('span','source-date',src.date.slice(0,10)));ul.append(li);
        if(src.publisher&&urlSafe(src.url))uniqueSources.set(src.publisher,src.url);
      }
      content.append(ul);
   }else content.append(node('p','empty-label',t.emptyLinks));
   article.append(copy);container.append(article);
 });
 for(const [key,target,empty] of [['listening','listening',t.emptyPodcast],['poetry','poems',t.emptyPoetry]]){
   const box=$(target);box.replaceChildren();
   if(!edition[key]?.length){box.append(node('p','empty-label',empty));continue}
   for(const item of edition[key]){const entry=node('article','listing');const a=link(item.title,item.url);if(item.lang)a.lang=item.lang;entry.append(a);let meta=[item.publisher,localText(item.region),item.lang?.toUpperCase()].filter(Boolean).join(' · ');if(meta)entry.append(node('p','',meta));box.append(entry)}
 }
 const list=$('other-sources');list.replaceChildren();
 if(!uniqueSources.size)list.append(node('li','',t.emptySource));else for(const [name,url] of uniqueSources){const li=node('li');li.append(link(name,url));list.append(li)}
 document.querySelector('.footer-note').textContent=edition.draft?t.footerNote:t.readyFooter;
}
function setLanguage(value){lang=value;try{localStorage.setItem('gorwel-language',lang)}catch{}render()}
$('lang-cy').addEventListener('click',()=>setLanguage('cy'));$('lang-en').addEventListener('click',()=>setLanguage('en'));
$('type-toggle').addEventListener('click',()=>{large=!large;try{localStorage.setItem('gorwel-large',String(large))}catch{}render()});
for(const a of document.querySelectorAll('.footer-links a'))a.addEventListener('click',()=>{const target=document.querySelector(a.getAttribute('href'));if(target)target.open=true});
render();
