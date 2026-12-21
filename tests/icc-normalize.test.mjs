import {test} from "node:test";
import assert from "node:assert/strict";
import {iccFixture,normalizeICCFormat,normalizeICCInnings,normalizeICCBall} from "../lib/icc-normalize.mjs";
import {deliveryOutcome,inningsMetrics} from "../lib/match-stats.mjs";
test("ICC native fixture matches score by team id and normalizes format",()=>{
 const m=iccFixture({match_id:"1",teama_id:"7",teama:"South Africa",teama_short:"SA",teamb_id:"3",teamb:"England",comp_type:"ODI International - w",recent:true,scores:[{team_id:3,team_runs:"100"}]});
 assert.equal(m.status,"recent");assert.equal(m.format,"ODI");assert.equal(m.teams[0].scores.length,0);assert.equal(m.teams[1].scores[0].runs,"100");assert.equal(normalizeICCFormat("T20 International - m"),"T20I");
});
test("actual ICC wicket detail is retained, not incorrectly classified as a dot",()=>{
 const b=normalizeICCBall({Isball:true,Iswicket:true,Over:"92.2",Runs:"0",Batsman_Name:"Batter",Bowler_Name:"Bowler",Ball_Speed:"132.7kph",Shot_Type:"Cover Drive",Score:"332/10"});
 assert.equal(b.speedKph,132.7);assert.equal(b.shotType,"Cover Drive");assert.equal(deliveryOutcome(b).kind,"wicket");assert.equal(b.score,"332/10");
 assert.equal(normalizeICCBall({Isball:false,Over:"92.2"}),null);
});
test("ICC partnerships and fall of wickets use feed player IDs",()=>{
 const data={Teams:{1:{Name_Full:"England",Players:{9:{Name_Full:"Player A"}}}},Innings:[{Battingteam:"1",Total:"100",Overs:"10.0",Wickets:"2",Partnerships:[{Runs:"25",Balls:"16",ForWicket:1,Batsmen:[{Batsman:"9",Runs:"20",Balls:"12"}]}],FallofWickets:[{Batsman:"9",Score:"25",Wicket_No:1, Overs:"2.4"}]}]};
 const i=normalizeICCInnings(data)[0];assert.equal(i.partnerships[0].batters[0].name,"Player A");assert.equal(i.fallOfWickets[0].name,"Player A");assert.equal(inningsMetrics(i,"ODI").projection,500);
});
