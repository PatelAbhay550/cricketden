import test from "node:test";
import assert from "node:assert/strict";
import {legalBalls,deliveryOutcome,summarizeDeliveries,inningsMetrics,csvCell,scorecardRows} from "../lib/match-stats.mjs";
test("overs use six legal balls, not decimal arithmetic",()=>{
 assert.equal(legalBalls("19.5"),119);assert.equal(legalBalls("7.6"),48);assert.equal(legalBalls("3.7"),null);assert.equal(legalBalls(null),null);
});
test("unknown and extra events aren't counted as numeric dots",()=>{
 assert.equal(deliveryOutcome({Runs:null}).kind,"unknown");
 assert.equal(deliveryOutcome({Runs:0,Ball_Event:"WD"}).kind,"extra");
 assert.equal(deliveryOutcome({Runs:0,Ball_Event:"W"}).kind,"wicket");
});
test("partial delivery samples preserve unknowns and grouping",()=>{
 const stats=summarizeDeliveries([{Over:"2.2",Runs:6,Batsman_Name:"A",Bowler_Name:"B"},{Over:"2.1",Runs:null,Ball_Event:"W"},{Over:"1.6",Runs:0}]);
 assert.equal(stats.knownRuns,6);assert.equal(stats.wickets,1);assert.equal(stats.dots,1);assert.equal(stats.boundaries,1);assert.equal(stats.overs[0].over,2);assert.equal(stats.overs[1].over,3);assert.equal(stats.matchups[0].runs,6);
});
test("projection uses only known limited-over format and wickets",()=>{
 const metrics=inningsMetrics({runs:100,overs:"10.0",wickets:2,batters:[{fours:4,sixes:3}]},"T20");
 assert.equal(metrics.pace,10);assert.equal(metrics.projection,200);assert.equal(metrics.boundaryTotal,34);
 assert.equal(inningsMetrics({runs:100,overs:10,wickets:2},"Test").projection,null);
 assert.equal(inningsMetrics({runs:100,overs:10,wickets:10},"T20").projection,null);
});
test("rows tolerate missing arrays and CSV cells escape formulas",()=>{
 assert.deepEqual(scorecardRows([{innings:[{}],teams:[]}],"batting"),[]);
 assert.equal(csvCell("=1+1"),'"\'=1+1"');
 assert.equal(csvCell('a"b'),'"a""b"');
});
