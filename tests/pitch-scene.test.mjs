import test from 'node:test';
import assert from 'node:assert/strict';
import {projectPitch,pitchCell,hitPitch} from '../lib/pitch-scene.mjs';
test('perspective widens toward bowler and maintains centerline',()=>{
 assert.equal(projectPitch(.5,0)[0],400);assert.equal(projectPitch(.5,1)[0],400);
 assert.ok(projectPitch(1,1)[0]-projectPitch(0,1)[0]>projectPitch(1,0)[0]-projectPitch(0,0)[0]);
});
test('zone and ball hit detection prioritize top marker',()=>{
 const points=pitchCell(2,3),x=points.reduce((a,p)=>a+p[0],0)/4,y=points.reduce((a,p)=>a+p[1],0)/4;
 assert.equal(hitPitch([{points,length:3}],x,y).length,3);
 assert.equal(hitPitch([{points,length:3},{x,y,radius:5,marker:"ball"}],x,y).marker,"ball");
 assert.equal(hitPitch([{points}],0,0),undefined);
});
import {drawPitch} from '../lib/pitch-scene.mjs';
import {aggregateGrid,deliveryGrid} from '../lib/bowling-heatmap.mjs';
test('renderer draws density cells and separate categorical/measured markers without errors',()=>{
 const gradient={addColorStop(){}};
 const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(obj,key)=>obj[key]??(()=>{}),set:(obj,key,value)=>(obj[key]=value,true)});
 const source=aggregateGrid([{line:3,length:4,balls:5,runs:3,wickets:2}]);
 const gridHits=drawPitch(ctx,{data:source,metric:"balls",aggregate:true});
 assert.equal(gridHits.length,1);
 const delivery=deliveryGrid([{pitchLine:"ON_THE_STUMPS",pitchLength:"FULL",totalRuns:0},{pitchCoordinates:{x:.5,y:.4,system:"pitch-normalized"},totalRuns:2}]);
 const hits=drawPitch(ctx,{data:delivery,markers:true,aggregate:false});
 assert.equal(hits.filter(h=>h.marker).length,2);
});
