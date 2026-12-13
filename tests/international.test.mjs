import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compare,direction,overlap,period,prepare,sharePath} from '../web/international-model.mjs';

const load=name=>JSON.parse(readFileSync(new URL('../web/'+name+'.json',import.meta.url)));
const source=load('comparison');
const data=prepare(source,load('benchmarks'),Object.values(source.domestic)[0].column!=null?load('data/reports'):{});
test('each pair has at least two complete matching year ends, with sources',()=>{
 for (const a of Object.values(data.domestic)) for (const b of Object.values(data.foreign)) {
   assert.ok(overlap(a,b).length>=2);
   for (const s of [a,b]) {
     for (const [year,[n,url,stamp]] of Object.entries(s.points)) {
       assert.ok(Number.isSafeInteger(n) && n>=0);
       assert.equal(new URL(url).protocol,'https:');
       if(s.drawer) assert.ok(stamp>year+'-'+String(s.end).padStart(2,'0')+'-01');
     }
   }
 }
});
test('every preset provides valid endpoints and round-trips the public state',()=>{
 for (const [,canada,abroad,from,to] of data.examples) {
   const state=compare(data,new URLSearchParams({canada,abroad,from,to}));
   assert.deepEqual([state.ca,state.other,state.start,state.end],[canada,abroad,from,to]);
   assert.deepEqual(compare(data,new URLSearchParams(sharePath(state))),state);
   for (const {values,change} of state.series) {
     assert.equal(values[0].value,100);
     assert.ok(Math.abs(values.at(-1).value-change-100)<1e-8);
   }
 }
});
test('periods reflect local report years, even when labels match',()=>{
 assert.equal(period(12,2025),'Jan 2025 – Dec 2025');
 assert.equal(period(10,2025),'Nov 2024 – Oct 2025');
 assert.equal(period(3,2025),'Apr 2024 – Mar 2025');
 assert.equal(period(7,2025),'Aug 2024 – Jul 2025');
 assert.equal(period(6,2025),'Jul 2024 – Jun 2025');
});
test('additional series, invalid query choices, zero base and absent year',()=>{
 const config=structuredClone(data);
 config.domestic.extra={points:{2020:[0],2022:[99]}};
 config.foreign.extra={points:{2020:[10],2021:[21],2022:[42]}};
 const s=compare(config,new URLSearchParams('canada=extra&abroad=extra&from=2022&to=1999'));
 assert.equal(s.relative,false);
 assert.equal(s.series[0].change,null);
 assert.equal(s.series[0].values[1],null);
 assert.equal(s.series[1].change,320);
 assert.equal(s.maximum,99);
 assert.deepEqual(compare(data,new URLSearchParams('canada=constructor&abroad=__proto__')),compare(data,new URLSearchParams()));
});
test('banking intake, opened cases, UK external cases, UK combined half years and US records',()=>{
 assert.equal(data.domestic.opened.points[2025][0],5375);
 assert.equal(data.domestic.received.points[2025][0],6329);
 assert.equal(data.foreign.fos.points[2025][0],305918);
 assert.equal(data.foreign.fca.points[2025][0],899910+857758);
 assert.equal(data.foreign.cfpb.points[2025][0],5442914);
});

test('describes matching and opposing moves without treating volume as a rate',()=>{
 const state={series:[{base:2,last:4,name:'CA'},{base:2,last:1,name:'UK'}],start:2024,end:2025};
 assert.match(direction(state),/CA counts rose while UK counts fell/);
 state.series[1].last=3;
 assert.match(direction(state),/Both counts rose/);
});
