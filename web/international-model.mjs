// A matching year label identifies two reports ending that year, never identical populations.
export function prepare(config, benchmarks, reports = {}) {
  const tabs = structuredClone(config);
  for (const spec of Object.values(tabs.domestic)) {
    if (Number.isInteger(spec.column)) {
      spec.points = Object.fromEntries(Object.entries(reports).map(([y, report]) =>
        [y, [report.total[spec.column], report.url + '#page=' + report.rows.at(-1)[1]]]));
    }
  }
  for (const [id, spec] of Object.entries(tabs.foreign)) {
    if (spec.drawer) spec.points = benchmarks[id];
  }
  return tabs;
}

export function overlap(a, b) {
  return Object.keys(a.points).map(Number).filter(y =>
    [a,b].every(s => Number.isSafeInteger(s.points[y]?.[0]) && s.points[y][0] >= 0))
    .sort((x,y) => x - y);
}

export function compare(config, params) {
  const choose = (specs, key) => Object.hasOwn(specs,key) ? key : Object.keys(specs)[0];
  const ca = choose(config.domestic, params.get('canada'));
  const other = choose(config.foreign, params.get('abroad'));
  const pair = [config.domestic[ca], config.foreign[other]];
  const years = overlap(...pair);
  if (years.length < 2) throw Error('Not enough matching years');
  const start = years.slice(0,-1).includes(+params.get('from')) ? +params.get('from') : years[0];
  const after = years.filter(y => y > start);
  const end = after.includes(+params.get('to')) ? +params.get('to') : after.at(-1);
  const displayYears = Array.from({length:end-start+1}, (_,i) => start+i);
  const relative = pair.every(s => s.points[start][0] > 0) && params.get('chart') !== 'counts';
  const series = pair.map(spec => {
    const base = spec.points[start][0], last = spec.points[end][0];
    const values = displayYears.map(y => {
      const [n,url,stamp] = spec.points[y] || [];
      if (!Number.isSafeInteger(n) || n < 0) return null;
      return {n,url,stamp,value:relative ? n * 100 / base : n};
    });
    return {...spec,base,last,values,change:base ? (last-base)*100/base : null};
  });
  const maximum = Math.max(1,...series.flatMap(s => s.values.map(pt => pt?.value ?? 0)));
  return {ca,other,series,years,start,end,after,displayYears,relative,maximum};
}

const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function period(end,year) {
  return months[end%12]+' '+(end===12 ? year : year-1)+' – '+months[end-1]+' '+year;
}
export function sharePath(state) {
  return '?' + new URLSearchParams({view:'international',canada:state.ca,abroad:state.other,
    from:state.start,to:state.end,chart:state.relative?'index':'counts'});
}

// A direction summary, never a difference in rates or a league table.
export function direction({series,start,end}) {
  const [a,b] = series;
  const trend = s => s.last > s.base ? 'rose' : s.last < s.base ? 'fell' : 'held steady';
  const result = trend(a) === trend(b) ? 'Both counts ' + trend(a) :
    a.name + ' counts ' + trend(a) + ' while ' + b.name + ' counts ' + trend(b);
  return result + ' between the reports ending in ' + start + ' and ' + end + '.';
}
