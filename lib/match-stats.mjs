// Cricket overs are base-six notation, not decimal fractions.
export function numeric(value) {
 if(value == null || value === "" || typeof value === "boolean") return null;
 const n=Number(value); return Number.isFinite(n)&&n>=0?n:null;
}
export function legalBalls(overs){
 if(overs==null || !/^\d+(?:\.[0-6])?$/.test(String(overs)))return null;
 const [whole,part="0"]=String(overs).split(".");return Number(whole)*6+Number(part);
}
export function scheduledOvers(format){
 const f=String(format||"").toLowerCase().replace(/[\s-]/g,"");
 if(["t20","t20i","twenty20"].includes(f))return 20;
 if(["odi","oneday","lista"].includes(f))return 50;
 return null;
}
export function deliveryOutcome(ball){
 const event=String(ball.Ball_Event??"").trim();
 if(/^(?:w|wicket|out|run out|bowled|caught|lbw|stumped|hit wicket)$/i.test(event))return {label:"W",kind:"wicket",runs:null};
 if(/wide|no.?ball|\bbye|\bleg.?bye|extra|^(?:\d+)?(?:wd|nb|lb|b)$/i.test(event))return {label:event,kind:"extra",runs:null};
 const runs=numeric(ball.Runs);
 return runs===null?{label:"?",kind:"unknown",runs:null}:{label:String(runs),kind:runs===0?"dot":runs===4||runs===6?"boundary":"runs",runs};
}
export function chronological(balls){
 return [...balls].reverse().sort((a,b)=>(numeric(a.Over)??Infinity)-(numeric(b.Over)??Infinity));
}
export function summarizeDeliveries(balls){
 const overs=new Map(), matchups=new Map();
 const totals={records:balls.length,dots:0,boundaries:0,wickets:0,extras:0,unknown:0,knownRuns:0};
 for(const b of chronological(balls)){
  const outcome=deliveryOutcome(b);
  if(outcome.kind==="dot")totals.dots++;
  if(outcome.kind==="boundary")totals.boundaries++;
  if(outcome.kind==="wicket")totals.wickets++;
  if(outcome.kind==="extra")totals.extras++;
  if(outcome.kind==="unknown")totals.unknown++;
  if(outcome.runs!==null)totals.knownRuns+=outcome.runs;
  if(/^\d+\.[1-6]$/.test(String(b.Over))){
   const over=Number(String(b.Over).split(".")[0])+1;
   const row=overs.get(over)||{over,runs:0,records:0,known:0,wickets:0};
   row.records++;if(outcome.runs!==null){row.runs+=outcome.runs;row.known++;}if(outcome.kind==="wicket")row.wickets++;overs.set(over,row);
  }
  if(b.Batsman_Name&&b.Bowler_Name){
   const key=JSON.stringify([b.Batsman_Name,b.Bowler_Name]);
   const row=matchups.get(key)||{batter:b.Batsman_Name,bowler:b.Bowler_Name,records:0,runs:0,known:0,dots:0,wickets:0};
   row.records++;if(outcome.runs!==null){row.runs+=outcome.runs;row.known++;}if(outcome.kind==="dot")row.dots++;if(outcome.kind==="wicket")row.wickets++;matchups.set(key,row);
  }
 }
 return {...totals,overs:[...overs.values()].sort((a,b)=>a.over-b.over),matchups:[...matchups.values()].sort((a,b)=>b.records-a.records)};
}
export function inningsMetrics(innings,format){
 const runs=numeric(innings?.runs),balls=legalBalls(innings?.overs),limit=scheduledOvers(format);
 const pace=runs!==null&&balls>0?runs*6/balls:null;
 const boundaryRuns=(innings?.batters||[]).map(p=>[numeric(p.fours),numeric(p.sixes)]);
 const boundaryTotal=boundaryRuns.length&&boundaryRuns.every(pair=>pair.every(v=>v!==null))?boundaryRuns.reduce((a,[four,six])=>a+four*4+six*6,0):null;
 return {pace,balls,runs,boundaryTotal,projection:limit&&pace!==null&&balls<limit*6&&numeric(innings?.wickets)!==null&&Number(innings.wickets)<10?Math.round(pace*limit):null};
}
export function scorecardRows(matches,type){
 return matches.flatMap(match=>(match.innings||[]).flatMap((inning,index)=>(type==="batting"?inning.batters||[]:inning.bowlers||[]).map(p=>({...p,team:inning.name,inning:index+1,series:match.series,format:match.format,match:match.teams.map(t=>t.short||t.name).join(" vs "),href:match.href}))));
}
export function csvCell(value){
 let s=String(value??"");
 if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
