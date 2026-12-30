import test from 'node:test';
import assert from 'node:assert/strict';
import {deliveryGrid,aggregateGrid,parseHeatmapImport} from '../lib/bowling-heatmap.mjs';
test('structured categories, unknowns and commentary fallback',()=>{
 const x=deliveryGrid([{pitchLine:"OUTSIDE_OFFSTUMP",pitchLength:"GOOD_LENGTH",totalRuns:4},{Commentary:"Yorker outside off",Runs:0,Ball_Event:"W"},{Commentary:"Drives for four",Runs:4},{pitchLine:"unrecognized",pitchLength:"FULL",Commentary:"full ball outside off"}]);
 assert.equal(x.total,4);assert.equal(x.mapped,2);assert.equal(x.structured,1);
 assert.equal(x.cells[3][1].runs,4);assert.equal(x.cells[1][1].wickets,1);
});
test('source grid preserves counts and rejects invalid coordinates',()=>{
 const g=aggregateGrid([{line:3,length:2,balls:3,runs:4,wickets:1},{line:0,length:2,balls:100}]);
 assert.equal(g.mapped,3);assert.equal(g.cells[1][2].runs,4);
});
test('import deduplicates overlapping windows, resolves players and keeps grids separate',()=>{
 const b={id:4,inningNumber:1,pitchLine:"DOWN_LEG",pitchLength:"FULL",bowlerPlayerId:10};
 const d=parseHeatmapImport({props:{appPageProps:{data:{content:{comments:[b],recentBallCommentary:{ballComments:[b]},innings:[{inningBowlers:[{player:{id:10,longName:"Test bowler"}}],inningOvers:[{balls:[b]}]}],bowlersPerformance:[{player:{name:"Test bowler"},lhbPitchMap:[],rhbPitchMap:[{line:3,length:2,balls:1}]}]}}}}});
 assert.equal(d.balls.length,1);assert.equal(d.balls[0].Bowler_Name,"Test bowler");assert.equal(d.aggregate.length,1);
});
test('missing data is rejected, missing runs stay unknown',()=>{
 assert.throws(()=>parseHeatmapImport({foo:"bar"}),/No supported/);
 const d=deliveryGrid([{pitchLine:"ON_THE_STUMPS",pitchLength:"FULL",totalRuns:null}]);
 assert.equal(d.cells[2][2].knownRuns,0);
});
