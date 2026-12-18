'use strict';
const $=id=>document.getElementById(id);
let articles=[], assignments=new Map();
const slots=$('slots');
for(let i=1;i<=5;i++){
  const field=document.createElement('div');field.className='field';
  const h=document.createElement('strong');h.textContent='Stori / Story '+i;field.append(h);
  for(const lang of ['cy','en']){
    const label=document.createElement('label');label.htmlFor='title-'+i+'-'+lang;label.textContent=lang==='cy'?'Teitl Cymraeg':'English title';
    const input=document.createElement('input');input.id=label.htmlFor;input.lang=lang;input.maxLength=200;field.append(label,input);
  }
  const c=document.createElement('p');c.id='count-'+i;c.className='empty-label';c.textContent='0 dolen / links';field.append(c);slots.append(field)
}
function isSafe(value){try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password}catch{return false}}
function updateCounts(){for(let i=1;i<=5;i++)$('count-'+i).textContent=[...assignments.values()].filter(x=>x===String(i)).length+' dolen / links'}
function render(){
 const query=$('search').value.toLowerCase().trim(),publisher=$('publisher').value;const root=$('candidates');root.replaceChildren();
 const matches=articles.filter(x=>(!publisher||x.publisher===publisher)&&(!query||[x.title,x.publisher,x.region].join(' ').toLowerCase().includes(query)));
 for(const article of matches){
   const row=document.createElement('article');row.className='candidate';const body=document.createElement('div');const h=document.createElement('h3');
   const a=document.createElement('a');a.href=article.url;a.textContent=article.title;a.target='_blank';a.rel='noopener noreferrer';if(article.lang)a.lang=article.lang;h.append(a);body.append(h);
   const meta=document.createElement('p');meta.textContent=[article.publisher,article.region,article.lang,article.date?.slice(0,10),article.author].filter(Boolean).join(' · ');body.append(meta);
   const area=document.createElement('div');const select=document.createElement('select');select.setAttribute('aria-label','Dewis adran / Select section: '+article.title);
   for(const [val,name]of [['','Peidio â chynnwys / Omit'],...Array.from({length:5},(_,i)=>[String(i+1),'Stori / Story '+(i+1)]),['listen','Gwrando / Listening'],['poetry','Barddoniaeth / Poetry']]){
     const option=document.createElement('option');option.value=val;option.textContent=name;select.append(option)
   }
   select.value=assignments.get(article.url)||'';select.onchange=()=>{if(select.value)assignments.set(article.url,select.value);else assignments.delete(article.url);updateCounts()};area.append(select);row.append(body,area);root.append(row)
 }
 if(!matches.length){let p=document.createElement('p');p.textContent='Dim canlyniadau / No matching candidates.';root.append(p)}
 updateCounts()
}
$('import').onchange=async()=>{
 const f=$('import').files[0];if(!f)return;
 try{const data=JSON.parse(await f.text());if(!Array.isArray(data.articles))throw Error('Invalid candidates.json');
   const map=new Map();for(const x of data.articles)if(x.title&&x.publisher&&isSafe(x.url)&&!map.has(x.url))map.set(x.url,x);
   articles=[...map.values()];assignments=new Map();const opts=$('publisher');opts.replaceChildren(new Option('Pob un / All',''));
   for(const p of [...new Set(articles.map(x=>x.publisher))].sort())opts.add(new Option(p,p));
   $('status').textContent=articles.length+' eitem / items · '+(data.failures?.length||0)+' methiant ffrwd / feed failures';render()
 }catch(e){$('status').textContent='Gwall / Error: '+e.message}
};
$('search').oninput=render;$('publisher').onchange=render;
$('export').onclick=()=>{
 const approved=$('approved').checked;const date=$('date').value;const stories=[];
 const select=(key)=>articles.filter(a=>assignments.get(a.url)===key).map(a=>({title:a.title,url:a.url,publisher:a.publisher,author:a.author||'',date:a.date||'',lang:a.lang||'',region:a.region||''}));
 for(let i=1;i<=5;i++){
   let cy=$('title-'+i+'-cy').value.trim(),en=$('title-'+i+'-en').value.trim();let links=select(String(i));
   if(!cy&&!en&&!links.length)continue;
   if(!cy||!en||links.length===0){$('export-status').textContent='Stori '+i+': mae angen dau deitl ac o leiaf un ddolen / Two titles and at least one link required.';return}
   stories.push({title:{cy,en},links})
 }
 if(approved&&(!date||!stories.length)){$('export-status').textContent='Mae angen dyddiad ac o leiaf un stori / A date and at least one story are required.';return}
 const obj={draft:!approved,date,stories,listening:select('listen'),poetry:select('poetry')};
 const blob=new Blob(['window.GORWEL_EDITION = '+JSON.stringify(obj,null,2)+';\n'],{type:'text/javascript;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='edition.js';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $('export-status').textContent='Ffeil wedi’i pharatoi / File prepared. Replace edition.js locally; nothing published.'
};
render();
