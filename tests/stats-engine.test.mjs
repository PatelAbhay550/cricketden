import {test} from "node:test";
import assert from "node:assert/strict";
import {getData,runQuery,presets,searchPlayers,ratio} from "../lib/stats-engine.mjs";
test("archive coverage and all five curated queries",()=>{
 assert.equal(getData().coverage.reduce((s,r)=>s+r[2],0),10165);
 for(const p of presets){const r=runQuery(p.query);assert.equal(r.error,null,p.slug);assert.ok(r.rows.length,p.slug);}
});
test("Kohli ODI against Australia matches archived innings totals",()=>{
 const r=runQuery(presets[0].query);assert.equal(r.summary[0].runs,2525);assert.equal(r.summary[0].dismissals,47);assert.equal(r.summary[0].average,53.72);assert.equal(r.rows.reduce((s,r)=>s+r.runs,0),2525);
});
test("death economy uses legal balls and sample qualification",()=>{
 const r=runQuery(presets[2].query);for(const row of r.rows){assert.ok(row.balls>=120);assert.equal(row.economy,ratio(row.runs*6,row.balls));}assert.ok(r.rows.every((v,i,a)=>!i||v.economy>=a[i-1].economy));
});
test("women's filters and invalid player handling",()=>{
 assert.ok(runQuery({mode:"average",format:"1",gender:"1",from:"2020",min:"10"}).rows.length);
 assert.ok(runQuery({mode:"compare",player:"ba607b88",player2:"ba607b88"}).error);
 assert.equal(searchPlayers("Virat Kohli")[0].id,"ba607b88");
});
test("venue denominator excludes no-result matches",()=>{
 const r=runQuery(presets[4].query);for(const row of r.rows){assert.equal(row.matches,row.wins+row.losses+row.draws+row.ties+row.noResult);assert.equal(row.winPct,ratio(row.wins*100,row.matches-row.noResult));}
});
