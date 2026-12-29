(function(){
'use strict';
/* Refuse to run inside someone else's page (clickjacking) */
let boxed=true;try{boxed=window.self!==window.top;}catch(e){}
if(boxed){const a=document.createElement('a');a.href=location.href;a.target='_blank';a.rel='noopener';a.textContent='Open the Harada chart in its own tab';document.getElementById('hm-app').replaceChildren(a);return;}
const MQ=window.matchMedia('(max-width:700px)'),phone=()=>MQ.matches;
const YEAR=2027,MON=['Start','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const mk=m=>m===0?(YEAR-1)+'-12':YEAR+'-'+String(m).padStart(2,'0');
const long=m=>m===0?'Start (Dec '+(YEAR-1)+')':MON[m]+' '+YEAR;
const SCORES=['Behind','On track','Ahead'],SCLS={'Behind':'s-b','On track':'s-o','Ahead':'s-a'};
const CFG=window.HARADA_CONFIG||{};
const DEF=['Health','Physical condition','Family','Family & Friends','Home','Work','Learn','Adventure'];
const NAMES=DEF.map((n,i)=>String((CFG.PILLARS||[])[i]||n));
const POS=[0,1,2,5,8,7,6,3];
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function blank(){return{version:3,updatedAt:'',theme:'',pillars:NAMES.map(n=>({name:n,attentionPoint:'',spotlight:null,actions:Array.from({length:8},()=>({text:'',scores:{}}))}))};}
const ts=v=>typeof v==='number'?v:(Date.parse(v)||0);
function textOf(a){const t=String((a&&(a.text??a.t))||''),w=String((a&&a.when)||'').trim();return t.trim()&&w?t+' ('+w+')':t;}
function scoresOf(a){const o={},src=(a&&a.scores)||{};for(let m=0;m<MON.length;m++){const v=src[mk(m)];if(SCORES.includes(v))o[mk(m)]=v;}return o;}
function latest(a){if(!a.text.trim())return null;for(let m=MON.length-1;m>=0;m--){const v=a.scores[mk(m)];if(v)return{m:m,v:v};}return null;}
const acts=p=>p&&(Array.isArray(p.actions)?p.actions:Array.isArray(p.items)?p.items:null);
function valid(d){return !!d&&Array.isArray(d.pillars)&&d.pillars.length===8&&d.pillars.every(p=>{const a=acts(p);return !!a&&a.length===8;});}
function norm(d){const u=ts(d.updatedAt);return{version:3,updatedAt:u?new Date(u).toISOString():'',theme:String(d.theme||''),pillars:d.pillars.map((p,i)=>({name:String(p.name==null?NAMES[i]:p.name),attentionPoint:String(p.attentionPoint??p.focus??''),spotlight:(Number.isInteger(p.spotlight)&&p.spotlight>=0&&p.spotlight<8)?p.spotlight:null,actions:acts(p).map(a=>({text:textOf(a),scores:scoresOf(a)}))}))};}
let store=null;try{localStorage.setItem('harada-t','1');localStorage.removeItem('harada-t');store=localStorage;}catch(e){store=null;}
/* Browser copy: one slot per Google account, plus one ('') for use without an account. base = version last seen in Drive. */
/* A copy hosted in a folder ending in -test uses its own browser copy and its own Drive file. */
const TEST=/^\/[^/]+-test\//.test(location.pathname),TAG=TEST?'-test':'';
const VER=3;let locked=false;   /* locked: data was written by a newer version of this page, so never overwrite it */
const LS='harada-2027-web'+TAG+':';
const getLS=k=>{try{return JSON.parse(store.getItem(LS+k)||'null');}catch(e){return null;}};
const setLS=(k,v)=>{try{store.setItem(LS+k,JSON.stringify(v));return true;}catch(e){return false;}};
const delLS=k=>{try{store.removeItem(LS+k);}catch(e){}};
const slot=a=>{const c=getLS('data:'+a);if(c&&c.data&&c.data.version>VER){locked=true;return null;}return c&&valid(c.data)?{base:String(c.base||''),data:norm(c.data)}:null;};
let me=getLS('me'),acct=me&&me.id?me.id:'';
let S,base='';{const c=slot(acct);S=c?c.data:blank();base=c?c.base:'';}
let month=(d=>d.getFullYear()===YEAR?d.getMonth()+1:d.getFullYear()>YEAR?12:0)(new Date());
let sel=0,tmr=null,armed=false;
const app=$('hm-app');
app.innerHTML=`<h2 class="sr-only hm-sr">Interactive Harada chart for 2027: a center theme, 8 pillars and 8 actions per pillar</h2>
<div id="hd"><h1>2027 Harada chart${TEST?' <span class="hd-test">TEST</span>':''}</h1><p id="hd-text" role="status"></p><div id="hd-btns"></div></div>
<div class="hm-wrap">
<div class="hm-main">
<div id="hm-ov"></div>
<button type="button" class="hm-btn" id="hm-ftog" aria-expanded="false">Show full chart</button>
<div class="hm-fw"><div class="hm-grid" id="hm-grid"></div></div>
<p class="hm-muted" style="margin:8px 0 0">Latest monthly score:<span class="hm-key s-b"></span>Behind<span class="hm-key s-o"></span>On track<span class="hm-key s-a"></span>Ahead<span class="hm-key spot"></span><b>Spotlight</b> (border follows the score). Click any cell to edit or score it.</p>
</div>
<div class="hm-side">
<div class="hm-card" id="hm-thc">
<label class="hm-lbl" for="hm-theme" style="margin-top:0">Theme for 2027 (center)</label>
<input class="hm-in" id="hm-theme" placeholder="One word or phrase that breaks ties">
</div>
<div class="hm-card" id="hm-edc" style="margin-top:12px">
<span class="hm-lbl hm-pl" style="margin-top:0">Pillars</span>
<div class="hm-chips" id="hm-chips"></div>
<div id="hm-ed"></div>
</div>
<div class="hm-card" id="hm-sum" style="margin-top:12px"></div>
<div class="hm-card" id="hm-dat" style="margin-top:12px">
<div style="display:flex;flex-wrap:wrap;gap:6px">
<button type="button" class="hm-btn" id="hm-exp">Export data</button>
<button type="button" class="hm-btn" id="hm-imp">Import data</button>
<button type="button" class="hm-btn" id="hm-print">Print</button>
<button type="button" class="hm-btn" id="hm-reset">Reset</button>
</div>
<div id="hm-io"></div>
</div>
</div>
</div>
<nav id="hm-nav" aria-label="Views"><button type="button" data-v="chart">Chart</button><button type="button" data-v="score">Score</button><button type="button" data-v="more">More</button></nav>`;
function cell(cls,txt,attrs,ph){const has=String(txt).trim()!=='';return `<button type="button" class="hm-c ${cls}${has?'':' empty'}" ${attrs}><span>${has?esc(txt):ph}</span></button>`;}
function renderGrid(){let h='';
for(let b=0;b<9;b++){
if(b===4){h+='<div class="hm-blk ctr">';for(let c=0;c<9;c++){if(c===4)h+=cell('thm',S.theme,'data-k="theme"','Theme');else{const k=POS.indexOf(c);h+=cell('pil',S.pillars[k].name,`data-k="p" data-p="${k}"`,'Pillar');}}h+='</div>';}
else{const pi=POS.indexOf(b),p=S.pillars[pi];h+=`<div class="hm-blk${pi===sel?' sel':''}">`;for(let c=0;c<9;c++){if(c===4)h+=cell('pil',p.name,`data-k="p" data-p="${pi}"`,'Pillar');else{const k=POS.indexOf(c),a=p.actions[k];const l=latest(a),sp=p.spotlight===k&&a.text.trim();const tip=a.text.trim()?a.text+(l?' | '+MON[l.m]+': '+l.v:' | not scored yet')+(sp?' | Spotlight':''):'Add an action';h+=cell((l?SCLS[l.v]:'')+(sp?' spot':''),a.text,`data-k="i" data-p="${pi}" data-i="${k}" title="${esc(tip)}" aria-label="${esc(tip)}"`,'+');}}h+='</div>';}}
$('hm-grid').innerHTML=h;
$('hm-ov').innerHTML=[0,1,2,3,4,5,6,7,8].map(c=>{if(c===4)return `<button type="button" class="hm-tile mid" data-k="theme">${esc(S.theme.trim()||'Theme')}</button>`;
const k=POS.indexOf(c),p=S.pillars[k];return `<button type="button" class="hm-tile" data-p="${k}"><b>${esc(p.name.trim()||'Pillar '+(k+1))}</b><span class="hm-dots" aria-hidden="true">${p.actions.map((a,q)=>{const l=latest(a);return `<i class="${a.text.trim()?'f ':''}${l?SCLS[l.v]:''}${p.spotlight===q&&a.text.trim()?' sp':''}"></i>`;}).join('')}</span></button>`;}).join('');}
function go(v){app.dataset.v=v;for(const b of $('hm-nav').children)b.setAttribute('aria-current',b.dataset.v===v?'page':'false');if(v==='score'){fitAll();chipIn();}if(phone())window.scrollTo(0,0);}
function chipIn(){const w=$('hm-chips'),c=w.querySelector('.on');if(c&&phone())w.scrollLeft=c.offsetLeft-w.offsetLeft-(w.clientWidth-c.offsetWidth)/2;}
function fit(t){t.style.height='auto';if(t.scrollHeight)t.style.height=(t.scrollHeight+2)+'px';}
function fitAll(){for(const t of document.querySelectorAll('.hm-txt'))fit(t);}
function renderChips(){$('hm-chips').innerHTML=S.pillars.map((p,i)=>`<button type="button" class="hm-chip${i===sel?' on':''}" data-p="${i}">${esc(p.name.trim()||'Pillar '+(i+1))}</button>`).join('');chipIn();}
function scoreLine(k){const a=S.pillars[sel].actions[k],off=a.text.trim()?'':' disabled',cur=a.scores[mk(month)]||'';
return `<div class="hm-segs" role="group" aria-label="${MON[month]} score for action ${k+1}">${SCORES.map(v=>`<button type="button" class="hm-seg ${SCLS[v]}${cur===v?' on':''}" data-a="score" data-i="${k}" data-v="${v}" aria-pressed="${cur===v}"${off}>${v}</button>`).join('')}</div><div class="hm-ms">${MON.map((n,m)=>{const v=a.scores[mk(m)];return `<button type="button" class="hm-m ${v?SCLS[v]:''}${m===month?' cur':''}${m===0?' st':''}" data-a="month" data-i="${k}" data-m="${m}" title="${long(m)}: ${v||'not scored'}" aria-label="${long(m)}: ${v||'not scored'}">${m===0?'D':n[0]}</button>`;}).join('')}</div>`;}
function star(k){const p=S.pillars[sel],b=$('hm-star'+k),has=!!p.actions[k].text.trim(),on=has&&p.spotlight===k;b.disabled=!has;b.classList.toggle('on',on);b.textContent=on?'\u2605':'\u2606';b.setAttribute('aria-pressed',on);b.title=on?'Remove from spotlight':'Put in the spotlight (one per pillar)';}
function renderScores(){for(let k=0;k<8;k++){$('hm-s'+k).innerHTML=scoreLine(k);$('hm-s'+k).parentNode.classList.toggle('nil',!S.pillars[sel].actions[k].text.trim());star(k);}$('hm-month').value=month;}
function renderEditor(){const p=S.pillars[sel];let rows='';
for(let k=0;k<8;k++){const a=p.actions[k];rows+=`<div class="hm-row"><span class="hm-muted">${k+1}</span><textarea class="hm-in hm-txt" rows="1" id="hm-t${k}" data-f="text" data-i="${k}" placeholder="Action or routine" enterkeyhint="done" aria-label="Action ${k+1}">${esc(a.text)}</textarea><button type="button" class="hm-star" id="hm-star${k}" data-a="spot" data-i="${k}" aria-label="Spotlight action ${k+1}"></button><div class="hm-sc" id="hm-s${k}"></div></div>`;}
$('hm-ed').innerHTML=`<details class="hm-set"${phone()?'':' open'}><summary>Edit pillar name and attention point</summary><label class="hm-lbl" for="hm-name">Pillar name</label><input class="hm-in" id="hm-name" data-f="name" value="${esc(p.name)}">
<label class="hm-lbl" for="hm-focus">Attention point (qualitative is fine)</label><textarea class="hm-ta" id="hm-focus" data-f="attentionPoint" rows="2" placeholder="What would be different by Dec 2027 if this went well?">${esc(p.attentionPoint)}</textarea></details>
<label class="hm-lbl" for="hm-month">Month you are scoring</label><select class="hm-sel" id="hm-month" style="width:180px">${MON.map((n,m)=>`<option value="${m}">${long(m)}</option>`).join('')}</select>
<span class="hm-lbl">8 actions: star one for the spotlight. Click a score again to clear it.</span>${rows}<button type="button" class="hm-btn pri hm-next" data-a="next">Next: ${esc(S.pillars[(sel+1)%8].name.trim()||'Pillar '+((sel+1)%8+1))}</button>`;fitAll();
renderScores();}
function renderSum(){let filled=0;const n={'Behind':0,'On track':0,'Ahead':0},sp=[];S.pillars.forEach(p=>p.actions.forEach((a,k)=>{if(!a.text.trim())return;filled++;const v=a.scores[mk(month)];if(v)n[v]++;if(p.spotlight===k)sp.push([a.text,p.name,latest(a)]);}));
const done=n['Behind']+n['On track']+n['Ahead'];
$('hm-sum').innerHTML=`<div class="hm-muted">Filled ${filled}/64 · ${MON[month]} scored ${done}/${filled}</div><div class="hm-muted" style="margin-top:4px">${SCORES.map(v=>`<span class="hm-key ${SCLS[v]}" style="margin-left:0"></span>${v} ${n[v]}`).join(' &nbsp; ')}</div><div class="hm-muted" style="margin-top:8px">Spotlight: ${sp.length?sp.length+'/8 pillars':'none yet, star one action per pillar'}</div>${sp.length?'<ul style="margin:4px 0 0;padding-left:18px;font-size:13px">'+sp.map(r=>`<li>${esc(r[0])} <span class="hm-muted">· ${esc(r[1])}${r[2]?' · '+MON[r[2].m]+': '+r[2].v:''}</span></li>`).join('')+'</ul>':''}`;}
function fmt(iso){return new Date(iso).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});}
const dirty=()=>!!S.updatedAt&&S.updatedAt!==base;
function persist(){clearTimeout(tmr);tmr=null;if(locked)return;if(!setLS('data:'+acct,{base:base,data:S})&&!store)lsBad=true;}
let lsBad=!store;
function touch(){let t=Date.now();if(t<=ts(S.updatedAt))t=ts(S.updatedAt)+1;S.updatedAt=new Date(t).toISOString();clearTimeout(tmr);tmr=setTimeout(persist,200);queueSave();bar();}
function changed(){renderGrid();renderChips();renderSum();touch();}
function renderAll(){$('hm-theme').value=S.theme;renderGrid();renderChips();renderEditor();renderSum();bar();}
$('hm-grid').addEventListener('click',e=>{const b=e.target.closest('.hm-c');if(!b)return;if(b.dataset.k==='theme'){go('more');$('hm-theme').focus();return;}const p=+b.dataset.p;if(p!==sel){sel=p;renderEditor();renderGrid();renderChips();}if(phone()){go('score');if(b.dataset.k==='i')$('hm-t'+b.dataset.i).parentNode.scrollIntoView({block:'center'});return;}const f=b.dataset.k==='i'?$('hm-t'+b.dataset.i):$('hm-name');if(f)f.focus();});
$('hm-ov').addEventListener('click',e=>{const b=e.target.closest('.hm-tile');if(!b)return;if(b.dataset.k){go('more');$('hm-theme').focus();return;}sel=+b.dataset.p;renderEditor();renderGrid();renderChips();go('score');});
$('hm-nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.v);});
$('hm-ftog').addEventListener('click',e=>{const on=app.classList.toggle('full');e.currentTarget.textContent=on?'Hide full chart':'Show full chart';e.currentTarget.setAttribute('aria-expanded',on);});
$('hm-ed').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('hm-txt')){e.preventDefault();if(phone())e.target.blur();}});
MQ.addEventListener('change',()=>{renderEditor();chipIn();});
window.addEventListener('resize',fitAll);
$('hm-chips').addEventListener('click',e=>{const b=e.target.closest('.hm-chip');if(!b)return;sel=+b.dataset.p;renderEditor();renderGrid();renderChips();});
$('hm-theme').addEventListener('input',e=>{S.theme=e.target.value;changed();});
function onEd(e){const el=e.target,f=el.dataset.f;if(!f)return;const p=S.pillars[sel];if(el.dataset.i!==undefined){if(f==='text'){if(/[\r\n]/.test(el.value))el.value=el.value.replace(/\s*[\r\n]+\s*/g,' ');fit(el);}p.actions[+el.dataset.i][f]=el.value;if(f==='text')renderScores();}else p[f]=el.value;changed();}
$('hm-ed').addEventListener('input',onEd);
$('hm-ed').addEventListener('change',e=>{if(e.target.id==='hm-month'){month=+e.target.value;renderScores();renderSum();}});
$('hm-ed').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const p=S.pillars[sel],k=+b.dataset.i,a=p.actions[k],t=b.dataset.a;let q='';
if(t==='next'){sel=(sel+1)%8;renderEditor();renderGrid();renderChips();window.scrollTo(0,0);return;}
if(t==='month'){month=+b.dataset.m;renderScores();renderSum();q='.hm-m[data-m="'+month+'"]';}
else if(t==='score'){const v=b.dataset.v;if(a.scores[mk(month)]===v)delete a.scores[mk(month)];else a.scores[mk(month)]=v;renderScores();changed();q='.hm-seg[data-v="'+v+'"]';}
else if(t==='spot'){p.spotlight=p.spotlight===k?null:k;renderScores();changed();}
if(q){const f=$('hm-s'+k).querySelector(q);if(f)f.focus();}});
const io=$('hm-io');
function ioArea(val,btns,note){return `<p class="hm-muted" style="margin:10px 0 4px">${note}</p><textarea class="hm-ta" id="hm-iota" rows="6" spellcheck="false">${esc(val)}</textarea><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">${btns}<span class="hm-muted" id="hm-iomsg"></span></div>`;}
function iomsg(t,err){const m=$('hm-iomsg');if(m){m.textContent=t;m.className=err?'hm-err':'hm-muted';}}
function dl(name,txt,type){try{const u=URL.createObjectURL(new Blob([txt],{type:type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);return true;}catch(e){return false;}}
function copyIO(){const t=$('hm-iota');if(!t)return;t.focus();t.select();const fb=()=>{let ok=false;try{ok=document.execCommand('copy');}catch(e){}iomsg(ok?'Copied':'Selected: press Ctrl+C or Cmd+C',false);};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(()=>iomsg('Copied',false),fb);}else fb();}
function dataJSON(){const j=x=>JSON.stringify(x);const pil=S.pillars.map(p=>'    {\n      "name": '+j(p.name)+',\n      "attentionPoint": '+j(p.attentionPoint)+',\n      "spotlight": '+j(p.spotlight)+',\n      "actions": [\n'+p.actions.map(a=>'        '+j({text:a.text,scores:a.scores})).join(',\n')+'\n      ]\n    }').join(',\n');
return ('{\n  "version": 3,\n  "updatedAt": '+j(S.updatedAt)+',\n  "theme": '+j(S.theme)+',\n  "pillars": [\n'+pil+'\n  ]\n}').replace(/</g,'\\u003c');}
function load(txt){let d=null;try{d=JSON.parse(String(txt).trim());}catch(e){d=null;}if(d&&d.version>VER){iomsg('This export comes from a newer version of this page. Reload the page first.',true);return;}if(!valid(d)){iomsg('That is not chart data. Paste the full export, starting with {',true);return;}S=norm(d);sel=0;renderAll();touch();persist();iomsg('Loaded.',false);}
$('hm-exp').addEventListener('click',()=>{const t=dataJSON();const d=dl('harada-2027-data.json',t,'application/json');io.innerHTML=ioArea(t,'<button type="button" class="hm-btn" data-a="copy">Copy</button>',d?'Downloaded harada-2027-data.json. The same data is below if you prefer to copy it.':'Your data as text. Copy it and keep it somewhere safe; paste it into Import data to restore.');});
$('hm-imp').addEventListener('click',()=>{io.innerHTML=ioArea('','<button type="button" class="hm-btn" data-a="load">Load</button><label class="hm-btn">Choose .json file<input type="file" accept=".json,application/json" data-a="file" style="display:none"></label>','Paste exported data below, or choose an exported .json file. Loading replaces what is on the chart now.');});
$('hm-print').addEventListener('click',()=>window.print());
$('hm-reset').addEventListener('click',e=>{const b=e.currentTarget;if(!armed){armed=true;b.textContent='Click again to clear everything';setTimeout(()=>{armed=false;b.textContent='Reset';},3000);return;}armed=false;b.textContent='Reset';{const u=S.updatedAt;S=blank();S.updatedAt=u;}sel=0;renderAll();touch();});
io.addEventListener('click',e=>{const a=e.target.dataset&&e.target.dataset.a;if(a==='copy')copyIO();else if(a==='load')load($('hm-iota').value);});
io.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.a==='file'&&el.files&&el.files[0]){const r=new FileReader();r.onload=()=>load(String(r.result));r.readAsText(el.files[0]);}});
io.addEventListener('input',e=>{if(e.target.id==='hm-iota')iomsg('',false);});

/* ---------- Google Drive ---------- */
const SCOPE='https://www.googleapis.com/auth/drive.file',FILE='harada-2027'+TAG+'.json',APP='harada2027'+TAG,API='https://www.googleapis.com/';
const CID=String(CFG.CLIENT_ID||'').trim(),ready=/\.apps\.googleusercontent\.com$/.test(CID);
let token=null,exp=0,client=null,fileId=null,rev=null,saveT=null,busy=false,again=false,remote=null;
let mode=ready?'off':'setup',note='';   /* setup | off | wait | sync | on | expired | offline | conflict | error */
const time=iso=>new Date(iso).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function bar(){const t=$('hd-text'),b=$('hd-btns');if(!t)return;const who=me&&me.email?me.email:'';let m='',c='',h='';
const con='<button type="button" class="hm-btn pri" data-g="connect">',out='<button type="button" class="hm-btn" data-g="out">Disconnect</button>';
if(mode==='setup'){m='Google Drive is not set up yet: add your client ID to config.js. Until then, everything stays in this browser.';c='warn';}
else if(mode==='off'){m=who?'Connect to load and save your chart ('+who+').'+(dirty()?' You have edits that are not in Drive yet.':''):'Connect your Google Drive to keep your chart safe and use it on any device.';c=dirty()?'warn':'';h=con+'Connect Google Drive</button>'+(who?out:'');}
else if(mode==='wait'){m='Waiting for Google sign-in...';h=con+'Try again</button>';}
else if(mode==='sync'){m='Syncing with Google Drive...';h=out;}
else if(mode==='on'){m=dirty()?'Saving...':base?'Saved in Google Drive, '+time(base)+(who?' ('+who+')':''):'Connected'+(who?' ('+who+')':'')+'. Your file is created with your first entry.';c='ok';h=out;}
else if(mode==='expired'){m='Google sign-in expired. '+(dirty()?'Your latest edits are kept in this browser: reconnect to save them.':'Reconnect to keep saving.');c='warn';h=con+'Reconnect</button>'+out;}
else if(mode==='offline'){m='No connection to Google Drive. Edits are kept in this browser and saved when you are back online.';c='warn';h='<button type="button" class="hm-btn" data-g="retry">Retry now</button>';}
else if(mode==='conflict'){m='Your chart was changed in two places. Drive version: '+(remote.updatedAt?time(remote.updatedAt):'unknown date')+'. This browser: '+time(S.updatedAt)+'. Which one do you want to keep? Export data first if you are not sure.';c='warn';h='<button type="button" class="hm-btn" data-g="theirs">Keep Drive version</button><button type="button" class="hm-btn" data-g="mine">Keep this browser\'s version</button>';}
else if(mode==='error'){m=note;c='bad';h=(token?'<button type="button" class="hm-btn" data-g="retry">Retry</button>':con+'Connect Google Drive</button>')+(who?out:'');}
if(locked){m='Your chart was saved by a newer version of this page. Nothing was changed. Reload the page to get the latest version (this can take 10 minutes after an update).';c='bad';h='<button type="button" class="hm-btn pri" data-g="reload">Reload</button>';}
if(lsBad)m+=' This browser blocks local storage, so edits are lost on reload unless they are saved in Drive.';
if(t.textContent!==m)t.textContent=m;$('hd').className=c;if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h;}}
function set(m,n){mode=m;note=n||'';bar();}
class Gone extends Error{}
async function call(path,opt){opt=opt||{};let res;
try{res=await fetch(API+path,{...opt,cache:'no-store',headers:{...(opt.headers||{}),Authorization:'Bearer '+token}});}catch(e){const x=new Error('offline');x.kind='offline';throw x;}
if(res.ok)return res;let why='';try{const e=(await res.json()).error;why=e.message||'';}catch(e){}
const x=new Error(why||('HTTP '+res.status));x.status=res.status;x.kind=res.status===401?'expired':(res.status===429||res.status>=500)?'offline':'error';throw x;}
function fail(e){if(e instanceof Gone)return;
if(e.kind==='expired'){token=null;try{sessionStorage.removeItem('harada-token'+TAG);}catch(x){}set('expired');}
else if(e.kind==='offline')set('offline');
else if(e.status===404){fileId=null;rev=null;set('error','The chart file was not found in your Drive. Retry to look for it again or create a new one.');}
else set('error','Google Drive answered: '+e.message);}
const alive=t=>{if(token!==t)throw new Gone();};
async function find(){const q=encodeURIComponent("appProperties has { key='app' and value='"+APP+"' } and trashed=false");
const j=await(await call('drive/v3/files?q='+q+'&orderBy=createdTime&pageSize=10&fields=files(id,headRevisionId)')).json();return j.files&&j.files[0]||null;}
async function pull(){const t=await(await call('drive/v3/files/'+fileId+'?alt=media')).text();let d=null;try{d=JSON.parse(t);}catch(e){}
if(d&&d.version>VER){locked=true;const x=new Error('');x.newer=true;throw x;}
if(!valid(d)){const x=new Error('');x.unreadable=true;throw x;}return norm(d);}
async function push(){const t=token,sent=S.updatedAt,body=dataJSON();let j;
if(fileId)j=await(await call('upload/drive/v3/files/'+fileId+'?uploadType=media&fields=id,headRevisionId',{method:'PATCH',headers:{'Content-Type':'application/json'},body:body})).json();
else{const B='harada'+Math.random().toString(36).slice(2);
j=await(await call('upload/drive/v3/files?uploadType=multipart&fields=id,headRevisionId',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+B},body:'--'+B+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:FILE,mimeType:'application/json',appProperties:{app:APP}})+'\r\n--'+B+'\r\nContent-Type: application/json\r\n\r\n'+body+'\r\n--'+B+'--'})).json();}
alive(t);fileId=j.id;rev=j.headRevisionId||null;base=sent;persist();}
/* Compare this browser with Drive, then load, save or ask. Never overwrites a Drive version this browser has not seen. */
async function sync(){if(locked||!token||mode==='conflict')return;if(busy){again=true;return;}busy=true;clearTimeout(saveT);const t=token;
try{if(mode!=='on')set('sync');
if(!fileId){const f=await find();alive(t);if(f){fileId=f.id;rev=null;}}
if(fileId){const m=await(await call('drive/v3/files/'+fileId+'?fields=headRevisionId,trashed')).json();alive(t);
if(m.trashed){fileId=null;rev=null;}
else if(!rev||m.headRevisionId!==rev){const d=await pull();alive(t);
if(d.updatedAt!==S.updatedAt){if(!dirty()){S=d;base=d.updatedAt;persist();rev=m.headRevisionId;renderAll();}
else if(d.updatedAt!==base){remote=d;rev=m.headRevisionId;set('conflict');return;}
else rev=m.headRevisionId;}
else{base=S.updatedAt;rev=m.headRevisionId;persist();}}}
if(dirty()||(!fileId&&S.updatedAt))await push();
set('on');}
catch(e){if(e.newer)bar();else if(e.unreadable)set('error','The chart file in your Drive cannot be read, so nothing was overwritten. Restore an older version in Drive (right-click '+FILE+', File information, Manage versions), then retry.');else fail(e);}
finally{busy=false;if(again||(mode==='on'&&dirty())){again=false;queueSave();}}}
function queueSave(){if(locked||!token||mode==='conflict'||mode==='setup'||mode==='error')return;clearTimeout(saveT);saveT=setTimeout(sync,1200);}
async function start(tok,until){if(locked){bar();return;}token=tok;exp=until;fileId=null;rev=null;remote=null;set('sync');const t=token;
try{const u=(await(await call('drive/v3/about?fields=user(permissionId,emailAddress)')).json()).user;alive(t);
persist();const id=u.permissionId;
if(id!==acct){const mine=slot(id);if(mine){S=mine.data;base=mine.base;}
else if(acct===''&&S.updatedAt){delLS('data:');base='';}   /* edits made before signing in move to this account */
else{S=blank();base='';}
acct=id;sel=0;}
me={id:id,email:u.emailAddress||''};setLS('me',me);persist();renderAll();
try{sessionStorage.setItem('harada-token'+TAG,JSON.stringify({t:token,e:exp,id:id}));}catch(e){}
await sync();}catch(e){fail(e);}}
function connect(){if(!ready)return;
if(!(window.google&&google.accounts&&google.accounts.oauth2)){set('error','The Google sign-in script did not load. Check your connection or ad blocker, then reload the page.');return;}
if(!client)client=google.accounts.oauth2.initTokenClient({client_id:CID,scope:SCOPE,
callback:r=>{if(r.error||!r.access_token){set('error','Google sign-in failed: '+(r.error_description||r.error||'no access given')+'.');return;}
if(!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){set('error','Drive access was not ticked on the Google screen. Connect again and allow it.');return;}
start(r.access_token,Date.now()+(+r.expires_in||3600)*1000);},
error_callback:e=>{if(e&&e.type==='popup_failed_to_open')set('error','Your browser blocked the Google window. Allow pop-ups for this site and try again.');else set(token?'on':acct&&exp?'expired':'off');}});
set('wait');client.requestAccessToken({prompt:'',login_hint:me&&me.email||undefined});}
function disconnect(){persist();if(dirty()&&!armedOut){armedOut=true;$('hd-text').textContent='You have edits that are not in Drive yet. They stay in this browser for when you reconnect. Click Disconnect again to continue.';setTimeout(()=>{armedOut=false;bar();},6000);return;}
armedOut=false;clearTimeout(saveT);if(!dirty())delLS('data:'+acct);token=null;exp=0;fileId=rev=remote=null;me=null;acct='';delLS('me');try{sessionStorage.removeItem('harada-token'+TAG);}catch(e){}
const c=slot('');S=c?c.data:blank();base=c?c.base:'';sel=0;mode='off';renderAll();}
let armedOut=false;
$('hd-btns').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g;
if(g==='reload')location.reload();else if(g==='connect')connect();else if(g==='out')disconnect();else if(g==='retry'){mode='sync';sync();}
else if(g==='theirs'){S=remote;base=S.updatedAt;remote=null;persist();mode='on';renderAll();sync();}
else if(g==='mine'){base=remote.updatedAt;remote=null;persist();mode='on';bar();sync();}});
const check=()=>{if(token&&Date.now()>exp-30000){fail({kind:'expired'});return;}if(token&&(mode==='on'||mode==='offline')&&!busy)sync();};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();else{persist();if(token&&dirty()&&mode==='on')sync();}});
window.addEventListener('online',check);
window.addEventListener('pagehide',persist);
setInterval(()=>{if(mode==='offline'||(token&&Date.now()>exp-30000))check();},30000);
window.addEventListener('beforeunload',e=>{persist();if(token&&!locked&&dirty()){e.preventDefault();e.returnValue='';}});
/* another tab of this site saved something: follow it if this tab has no edits of its own */
window.addEventListener('storage',e=>{if(e.key!==LS+'data:'+acct||!e.newValue)return;const c=slot(acct);if(!c||mode==='conflict'||tmr)return;
if(ts(c.data.updatedAt)>ts(S.updatedAt)){S=c.data;base=c.base;renderAll();}else if(c.data.updatedAt===S.updatedAt&&c.base!==base){base=c.base;bar();}});
if(TEST){document.title='TEST - '+document.title;app.classList.add('test');}
go('chart');
renderAll();
if(ready){try{const k=JSON.parse(sessionStorage.getItem('harada-token'+TAG)||'null');if(k&&k.id===acct&&k.e>Date.now()+60000)start(k.t,k.e);}catch(e){}}
})();
