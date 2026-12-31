import test from "node:test";
import assert from "node:assert/strict";
import {matchSummary,summaryHeight,drawMatchSummary} from "../lib/match-summary.mjs";
const match={id:"34",status:"recent",series:"Test series",name:"Third Test",venue:"Example ground",description:"Match drawn",teams:[{name:"Team One",short:"ONE"},{name:"Team Two",short:"TWO"}],innings:[
{name:"ONE",runs:228,wickets:10,overs:80,batters:[{name:"DNB",runs:0,balls:0,dismissal:"Did not bat"},{name:"A",runs:"58",balls:125,dismissal:"caught"},{name:"B",runs:48,balls:68,dismissal:"not out"},{name:"C",runs:27,balls:83},{name:"D",runs:23,balls:52},{name:"E",runs:3}],bowlers:[{name:"X",wickets:2,runs:60},{name:"Y",wickets:"4",runs:14},{name:"Z",wickets:3,runs:66}]},{name:"TWO",runs:316,wickets:7,batters:[],bowlers:[]},{name:"ONE",runs:100,wickets:2,batters:[],bowlers:[]}]};
test("rank top four, preserve values, mark only confirmed not-out, map innings to teams",()=>{
 const s=matchSummary(match);assert.equal(s.innings[0].teamName,"Team One");assert.equal(s.innings[0].score,"228/10");assert.deepEqual(s.innings[0].batters.map(b=>b.runs),["58","48*","27","23"]);assert.deepEqual(s.innings[0].bowlers.map(b=>b.figures),["4–14","3–66","2–60"]);assert.equal(s.innings[1].sequence,1);assert.equal(s.innings[2].label,"Second innings");assert.equal(s.result,"Match drawn");
});
test("missing stats remain missing and no result is invented",()=>{
 const s=matchSummary({innings:[{name:"A",runs:0,batters:[{name:"No data",runs:null}],bowlers:[{name:"Unknown",wickets:null,runs:null}]}]});assert.equal(s.innings[0].score,"0");assert.equal(s.innings[0].batters.length,0);assert.equal(s.innings[0].bowlers.length,0);assert.equal(s.result,"Result not available");
});
test("dynamic image height covers every innings and renderer executes",()=>{
 const model=matchSummary(match),ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:s=>({width:s.length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 assert.ok(summaryHeight(model)>summaryHeight(matchSummary({innings:[]})));assert.doesNotThrow(()=>drawMatchSummary(ctx,model));
});
