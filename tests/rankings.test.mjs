import test from "node:test";
import assert from "node:assert/strict";
import {normalizeRankings,validDate,monthlyDates,historySnapshots,bestRating} from "../lib/rankings.mjs";
const response=(actualDate,rank)=>({data:{"bat-rank":{rank_date:actualDate,rank}}});
test("tied ranks inherit preceding published rank without re-ranking",()=>{
 const rows=normalizeRankings(response("2025-12-01",[{no:"3",Player_id:"1","Player-name":"A",Points:"500",careerbest:"650 v England 2024",change:"(+2)"},{no:"=",Player_id:"2","Player-name":"B",Points:"500",change:"(-1)"},{no:"5",Player_id:"3","Player-name":"C",Points:"495"}]),"bat").rows;
 assert.deepEqual(rows.map(r=>r.rank),[3,3,5]);assert.equal(rows[0].careerBest,650);assert.equal(rows[0].change,2);assert.equal(rows[1].change,-1);
});
test("team rating is distinct from total points",()=>{
 const r=normalizeRankings(response("2025-12-01",[{no:"1",team_id:"7",team_name:"South Africa",Country:"South Africa",Rating:"125",Points:"3262",Matches:"26"}]),"team").rows[0];
 assert.equal(r.rating,125);assert.equal(r.points,3262);assert.equal(r.matches,26);
});
test("historical data cannot be newer than date requested",()=>{
 assert.equal(normalizeRankings(response("2025-12-01",[]),"bat","2025-11-01"),null);
 assert.equal(validDate("2025-02-30","2026-01-01"),false);
 assert.equal(validDate("2025-02-28","2026-01-01"),true);
});
test("monthly dates clamp month ends and leap years",()=>{
 assert.deepEqual(monthlyDates("2024-03-31",3),["2024-01-31","2024-02-29","2024-03-31"]);
});
test("history deduplicates actual snapshots and preserves missing players",()=>{
 const p={actualDate:"2025-10-01",rows:[{id:"1",rank:1,rating:830}]};
 const series=historySnapshots(["2025-10-02","2025-11-02","2025-12-02"],[p,p,null],["1","2"]);
 assert.equal(series.length,2);assert.equal(series[0].players[1].rating,null);assert.equal(series[1].available,false);
 assert.deepEqual(bestRating("—"),{rating:null,detail:"—"});
});
