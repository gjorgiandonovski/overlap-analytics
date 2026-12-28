'use strict';
const $ = id => document.getElementById(id);
const icon = (name, size=17) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(i => i.outerHTML = icon(i.dataset.icon));
const fmt = n => n.toLocaleString('en-US');
const labels = {
  all:'All accounts', past:'Earlier only', mutual:'Mutuals', outgoing:'Not following back', incoming:'Followers only',
  joined:'New followers', missing:'Missing followers', added:'New following', removed:'No longer following'
};
let demo, now, before, saved, groups, changes, people, filtered;
let page, filter, offset;
const pageSize = 12;

function load(snapshot, isSample=false) {
  demo = isSample;
  ({now,before,saved} = snapshot);
  groups = Audit.summarize(now);
  changes = before && Audit.compare(now,before);
  people = new Map();
  for (const [key,list] of Object.entries(groups)) {
    for (const name of list) people.set(name,key);
  }
  // Keep the sample order mixed so each category is visible.
  if (demo) {
    const ordered = new Map();
    const lists = Object.values(groups);
    for (let i=0; i<Math.max(...lists.map(x=>x.length)); i++) {
      for (const list of lists) if (i<list.length) ordered.set(list[i],people.get(list[i]));
    }
    people = ordered;
  }
  $('source').textContent = demo ? 'Demo data' : 'Imported data';
  $('source').className = demo ? 'sample' : 'imported';
  $('reset').hidden = demo;
  go('overview');
}

function waves() {
  let paths = '';
  for (let i=0;i<49;i++) {
    const t=i/48;
    paths += `<path d="M 0 ${207+65*t} C 180 ${238+t*40}, 230 ${86+t*260}, 372 ${139+t*90} S 574 ${-20+t*241}, 690 ${43+t*175}" stroke="url(#ink)" stroke-width="1.15" fill="none"/>`;
  }
  return `<svg class="waves" aria-hidden="true" viewBox="0 0 640 210" preserveAspectRatio="none">
    <defs><linearGradient id="ink"><stop stop-color="#1d5e54"/><stop offset=".54" stop-color="#39ba93"/><stop offset="1" stop-color="#baf6bf"/></linearGradient></defs>
    ${paths}</svg>`;
}

function overview() {
  const total = people.size;
  const mutuals = groups.mutual.length;
  const rate = now.following.size ? (100*mutuals/now.following.size).toFixed(1)+'%' : '—';
  const keys = Object.keys(groups);
  return `<div class="stats">
    <article class="hero">
      <div class="sun"></div>${waves()}
      <h2>Follow-back rate</h2><strong>${rate}</strong>
      <div>${fmt(mutuals)} of ${fmt(now.following.size)} accounts follow you back</div>
      <button data-kind="mutual">View mutuals ${icon('ArrowRight',16)}</button>
    </article>
    <article class="breakdown">
      <h2>Connection breakdown</h2>
      <div class="bar" aria-hidden="true">${keys.map(k => groups[k].length ? `<span class="${k}" style="flex:${groups[k].length}"></span>` : '').join('')}</div>
      ${keys.map(k=>`<button class="legend ${k}" data-kind="${k}"><span></span>${labels[k]}<b>${fmt(groups[k].length)}</b><small>${total ? (100*groups[k].length/total).toFixed(1) : '0.0'}%</small></button>`).join('')}
    </article></div>`;
}

function go(view) {
  page=view;
  $('title').textContent = {overview:'Connections',changes:'Changes',saved:'Saved accounts'}[page];
  document.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-current',b.dataset.page===page?'page':'false'));
  const comparing = page==='changes';
  $('directory').hidden = comparing && !changes;
  $('listTitle').textContent = comparing ? 'Account changes' : 'Accounts';
  if (comparing) {
    $('summary').innerHTML = changes ?
      '<p>Comparing the earlier export with the current one. A missing username can also mean a rename, deactivation or incomplete export.</p>' :
      '<article class="empty"><h2>Compare two snapshots</h2><p>Add an earlier and a current export from the same account to see what changed.</p><button class="primary" id="compare">Import both exports</button></article>';
    if (!changes) {
      $('compare').onclick = openImport;
      return;
    }
  } else {
    $('summary').innerHTML = page==='overview' ? overview() :
      '<div class="saved-summary"><p>Bookmarked for this session. Export a CSV before you leave to keep a copy.</p><button class="outline" id="clearSaved">Clear saved</button></div>';
  }
  $('sort').value='default';
  $('sortName').textContent='Sort';
  choose(comparing ? 'joined' : 'all');
}

function choose(kind) {
  filter=kind;
  offset=0;
  $('search').value='';
  render();
}

function render() {
  const comparing = page==='changes';
  const list = comparing ? changes : {all: [...people.keys()], ...groups};
  if (page==='saved') {
    list.all = [...saved];
    const past = list.all.filter(n => !people.has(n));
    if (past.length) list.past = past;
    else if (filter==='past') filter='all';
  }
  const subset = key => page==='saved' ? list[key].filter(n=>saved.has(n)) : list[key];
  $('tabs').innerHTML = Object.keys(list).map(k=>
    `<button data-kind="${k}" aria-pressed="${filter===k}">${labels[k]} <span>${fmt(subset(k).length)}</span></button>`).join('');
  const query = $('search').value.trim().toLowerCase().replace(/^@/,'');
  filtered = subset(filter).filter(name=>name.includes(query));
  if ($('sort').value!=='default') {
    filtered.sort();
    if ($('sort').value==='za') filtered.reverse();
  }
  if (offset>=filtered.length) offset=Math.max(0,Math.floor((filtered.length-1)/pageSize)*pageSize);
  if (page==='saved') $('clearSaved').hidden=!saved.size;
  $('export').disabled=!filtered.length;
  $('prev').disabled=offset===0;
  $('next').disabled=offset+pageSize>=filtered.length;
  $('count').textContent=filtered.length ? `${fmt(offset+1)}–${fmt(Math.min(offset+pageSize,filtered.length))} of ${fmt(filtered.length)} accounts` : '0 accounts';
  $('rows').innerHTML=filtered.length ? filtered.slice(offset,offset+pageSize).map(row).join('') :
    `<div class="empty">${icon('Search',25)}<h3>${query?'No matches':page==='saved'?'No bookmarks in this view':'No accounts in this group'}</h3>${query?'Try another username.':page==='saved'?'Use the bookmark next to an account to save it here.':''}</div>`;
}

// Only validated handles and the built-in demo names reach the template.
function row(name) {
  const type = page==='changes' ? filter : (people.get(name) || 'past');
  const initial = name[0].toUpperCase();
  const hue = [...name].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,0)%360;
  const mark = saved.has(name);
  return `<div class="row">
    <div class="handle"><span class="avatar" aria-hidden="true" style="--h:${hue}">${initial}</span><span title="@${name}">@${name}</span></div>
    <span class="chip ${type}">${labels[type]}</span>
    <button class="bookmark" data-save="${name}" aria-pressed="${mark}" aria-label="${mark?'Unsave':'Save'} ${name}">${icon('Bookmark',19)}</button>
    ${demo ? '' : `<a href="https://www.instagram.com/${name}/" rel="noopener noreferrer" target="_blank" aria-label="Open ${name} on Instagram">${icon('ArrowUpRight',19)}</a>`}
  </div>`;
}

document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const {page:target,kind,save}=button.dataset;
  if (target) go(target);
  if (kind) {
    choose(kind);
    if (button.closest('#summary')) $('directory').scrollIntoView({block:'nearest'});
    $('tabs').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  }
  if (save) {
    saved.has(save) ? saved.delete(save) : saved.add(save);
    render();
    document.querySelector(`[data-save="${save}"]`)?.focus({preventScroll:true});
  }
  if (button.id==='clearSaved' && confirm('Remove all saved accounts from this session?')) {
    saved.clear();
    choose('all');
    document.querySelector('[data-page="saved"]').focus({preventScroll:true});
  }
  if (button.matches('.close')) button.closest('dialog').close();
});
$('search').oninput=()=>{offset=0;render()};
$('sort').onchange=()=>{
  $('sortName').textContent={default:'Sort',az:'A to Z',za:'Z to A'}[$('sort').value];
  offset=0;
  render();
};
for (const [id,delta] of [['prev',-1],['next',1]]) $(id).onclick=()=>{
  offset+=delta*pageSize;
  render();
  $('directory').scrollIntoView({block:'start'});
};
$('export').onclick=()=>{
  const lines=filtered.map(n=>[n,labels[page==='changes'?filter:(people.get(n)||'past')],saved.has(n)?'yes':'no'].join(','));
  const csv=['username,category,saved',...lines].join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download=`overlap-${demo?'sample-':''}${page}-${filter}.csv`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};

let inputs={};
function assign(id,files) {
  inputs[id]=Array.from(files);
  const caption=$(id).nextElementSibling;
  caption.textContent=files.length ? inputs[id].map(f=>f.name).join(', ') :
    id==='current'?'Choose files or drop them here':'Compare the same account at two points in time';
  $(id).parentNode.classList.toggle('ready',!!files.length);
  $('removeEarlier').hidden=!inputs.earlier?.length;
  $('swapExports').disabled=!(inputs.current?.length && inputs.earlier?.length);
  $('error').textContent='';
}
for (const id of ['current','earlier']) {
  const input=$(id), box=input.parentNode;
  input.onchange=()=>assign(id,input.files);
  box.ondragover=e=>{e.preventDefault();box.classList.add('hover')};
  box.ondragleave=()=>box.classList.remove('hover');
  box.ondrop=e=>{
    e.preventDefault();
    box.classList.remove('hover');
    assign(id,e.dataTransfer.files);
  };
}
$('swapExports').onclick=()=>{
  const current=inputs.current, earlier=inputs.earlier;
  $('current').value='';
  $('earlier').value='';
  assign('current',earlier);
  assign('earlier',current);
};
$('removeEarlier').onclick=()=>{$('earlier').value='';assign('earlier',[])};
function openImport(){ $('importer').showModal(); }
$('help').onclick=$('upload').onclick=openImport;
$('privacy').onclick=()=>$('info').showModal();
$('reset').onclick=()=>{if(confirm('Clear the imported data and bookmarks and return to the demo?')) load(sample(),true)};
$('importer').onclose=()=>{
  for (const id of ['current','earlier']) {$(id).value='';assign(id,[])}
};
$('analyze').onclick=async()=>{
  $('analyze').disabled=true;
  const current=inputs.current, earlier=inputs.earlier;
  try {
    const now=await Audit.parse(current||[]);
    const before=earlier?.length ? await Audit.parse(earlier) : null;
    if (!$('importer').open || current!==inputs.current || earlier!==inputs.earlier) return;
    load({now,before,saved:new Set()});
    $('importer').close();
    window.scrollTo(0,0);
  } catch(err) {
    $('error').textContent=err.message;
  } finally { $('analyze').disabled=false; }
};
load(sample(),true);
