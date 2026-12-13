import {compare, direction, period, prepare, sharePath} from './international-model.mjs';

const $ = id => document.getElementById(id);
const node = (type, text, cls) => {
  const item = document.createElement(type);
  if (text != null) item.textContent = text;
  if (cls) item.className = cls;
  return item;
};
function link(text, url) {
  const item = node('a',text);
  item.href = url;
  item.referrerPolicy = 'no-referrer';
  return item;
}
function options(id, rows, current) {
  $(id).replaceChildren(...rows.map(([key,text]) => new Option(text,key)));
  $(id).value = String(current);
}
const number = n => n.toLocaleString('en-CA');
function percent(n) {
  if (n === null) return 'Start count was zero';
  return n.toLocaleString('en-CA',{maximumFractionDigits:1,signDisplay:'exceptZero'})+'%';
}
function summary(s, state) {
  const box = node('div', null, 'world-summary');
  box.append(node('h3',s.name+' · '+s.label),
    node('strong',percent(s.change)),
    node('div',number(s.base)+' in '+state.start+' → '+number(s.last)+' in '+state.end),
    node('p',s.definition));
  return box;
}
function bar(s,i,state) {
  const point = s.values[i], year = state.displayYears[i];
  const row = node('div',null,'world-bar');
  const label = node('div',s.name+' · '+period(s.end,year),'world-period');
  if (!point) {
    row.append(label,node('span','No published figure in this edition'));
    return row;
  }
  const track = node('div',null,'world-track');
  track.setAttribute('aria-hidden','true');
  const fill = node('div');
  fill.style.width = point.value * 100 / state.maximum + '%';
  track.append(fill);
  const value = node('div',null,'world-quantity');
  const count = link(number(point.n),point.url);
  const title = s.name+' · '+s.label+' · '+period(s.end,year)+' · '+number(point.n)+' · source';
  count.title = title;
  count.setAttribute('aria-label',title);
  if (state.relative) value.append(node('span',point.value.toFixed(1)+' index'));
  value.append(count);
  row.append(label,track,value);
  return row;
}
function draw(state) {
  const {series,years,start,end,after,relative} = state;
  options('world-first',years.slice(0,-1).map(y=>[y,y]),start);
  options('world-last',after.map(y=>[y,y]),end);
  $('world-ca').value=state.ca;
  $('world-other').value=state.other;
  $('world-scale').value=relative?'index':'counts';
  $('world-scale').options[0].disabled=series.some(s=>s.base===0);
  $('world-direction').textContent=direction(state);
  $('world-results').replaceChildren(...series.map(s=>summary(s,state)));
  $('world-years').textContent='Reports ending in '+start+'–'+end;
  $('world-scale-note').textContent=(relative
    ? 'Each series starts at 100. A value of 125 means 25% more records than in '+start+'.'
    : 'Both bars use the same scale from zero to '+number(state.maximum)+' records.')+
    ' The year labels refer to different reporting windows. Select a count to check the report.';
  $('world-chart').replaceChildren(...state.displayYears.map((year,i) => {
    const row = node('div',null,'world-year');
    row.append(node('strong',year),...series.map(s=>bar(s,i,state)));
    return row;
  }));
  $('world-link').href=sharePath(state);
  $('world-copy-state').textContent='';
  const stamps=[...new Set(series[1].values.flatMap(v=>v?.stamp?[v.stamp]:[]))].sort();
  const notes=$('world-notes');
  notes.replaceChildren('These are reviewed annual figures. Change is the difference between the final and first count divided by the first count, separately for each series. ');
  if (stamps.length) {
    notes.append('International figures from the ',
      link('Data Drawer archive','/datadrawer/?drawer='+series[1].drawer),
      ' captured '+stamps.join(', ')+'. ');
  }
  notes.append('Years without both endpoints are excluded from the selectors. A missing year has no reported figure here.');
}

let current, pending;
function render(config,params) {
  current=compare(config,params);
  draw(current);
  $('world-ready').hidden=false;
  $('world-state').hidden=true;
}
async function setup() {
  const load = async path => {
    const response = await fetch('./'+path,{credentials:'omit'});
    if (!response.ok) throw Error('Missing annual comparison');
    return response.json();
  };
  const [config,benchmarks]=await Promise.all([load('comparison.json'),load('benchmarks.json')]);
  const reports=Object.values(config.domestic).some(s=>s.column != null) ? await load('data/reports.json') : {};
  const data=prepare(config,benchmarks,reports);
  $('world-heading').textContent=data.question;
  $('world-intro').textContent=data.scope;
  $('world-warning').replaceChildren(data.caveat+' ',link('Coverage details',data.noteURL));
  $('world-credit').replaceChildren(data.credit+' ',link(data.licenseTitle,data.licenseUrl));
  const entries=(group,foreign)=>Object.entries(group).map(([k,s])=>[k,(foreign?s.name+' · ':'')+s.label]);
  options('world-ca',entries(data.domestic,false),'');
  options('world-other',entries(data.foreign,true),'');
  const update=params=>{
    render(data,params);
    history.replaceState(null,'',sharePath(current));
  };
  for (const [label,canada,abroad,from,to] of data.examples) {
    const button=node('button',label);
    button.type='button';
    button.onclick=()=>update(new URLSearchParams({canada,abroad,from,to}));
    $('world-examples').append(button);
  }
  for (const id of ['ca','other','first','last','scale']) {
    $('world-'+id).onchange=()=>update(new URLSearchParams({
      canada:$('world-ca').value,abroad:$('world-other').value,from:$('world-first').value,
      to:$('world-last').value,chart:$('world-scale').value,
    }));
  }
  $('world-copy').onclick=async()=>{
    try {
      await navigator.clipboard.writeText($('world-link').href);
      $('world-copy-state').textContent='Link copied.';
    } catch {
      $('world-copy-state').textContent='Use the link beside the button.';
    }
  };
  return data;
}

const international=()=>new URLSearchParams(location.search).get('view')==='international';
let domesticURL=international()?location.pathname:location.href;
function show(world) {
  $('domestic').hidden=world;
  $('international').hidden=!world;
  $('canada-tab').setAttribute('aria-pressed',String(!world));
  $('world-tab').setAttribute('aria-pressed',String(world));
  const method=document.querySelector('header a[href="#sources"],header a[href="#world-sources"]');
  if (method) method.href=world?'#world-sources':'#sources';
  if (!world) return;
  pending ??= setup();
  pending.then(data=>render(data,new URLSearchParams(location.search))).catch(()=>{
    $('world-state').hidden=false;
    $('world-state').textContent='The annual figures could not load. Try reloading or switch to Canada.';
  });
}
$('world-tab').onclick=()=>{
  if (international()) return;
  domesticURL=location.href;
  history.pushState(null,'',current?sharePath(current):'?view=international');
  show(true);
};
$('canada-tab').onclick=()=>{
  if (!international()) return;
  history.pushState(null,'',domesticURL);
  show(false);
};
window.addEventListener('popstate',()=>show(international()));
$('ledger-nav').hidden=false;
show(international());
