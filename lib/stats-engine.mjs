import {gunzipSync} from "node:zlib";
import payload from "./stats-data/index.mjs";
let dataset,playerTeams;
export function getData(){
 if(!dataset)dataset=JSON.parse(gunzipSync(Buffer.from(payload,"base64")).toString("utf8"));
 return dataset;
}
export const formats=["Test","ODI","T20I"];
export const aliases={
 ba607b88:["Virat Kohli","3993"],"740742ef":["Rohit Sharma","3852"],"12b610c2":["Travis Head","62023"],a343262c:["Joe Root","10129"]
};
export const presets=[
 {slug:"virat-kohli-odi-vs-australia",title:"Virat Kohli ODI batting against Australia",description:"Explore Virat Kohli’s ODI runs, batting average, hundreds and yearly record against Australia in the archived matches.",query:{mode:"player",format:"1",gender:"0",player:"ba607b88",opponent:"Australia"}},
 {slug:"highest-test-batting-averages-since-2020",title:"Highest men's Test batting averages since 2020",description:"Compare qualified Test batters since 2020, with at least 20 dismissals, using recorded innings.",query:{mode:"average",format:"0",gender:"0",from:"2020",min:"20"}},
 {slug:"best-t20i-death-over-bowlers",title:"Best men's T20I death-over bowlers",description:"Rank T20I bowlers by economy in overs 16–20, with at least 120 legal deliveries.",query:{mode:"death",format:"2",gender:"0",min:"120",from:"2020"}},
 {slug:"rohit-sharma-vs-travis-head",title:"Rohit Sharma vs Travis Head across formats",description:"Compare both batters in Test, ODI and T20I cricket using archived match-level statistics.",query:{mode:"compare",format:"all",gender:"0",player:"740742ef",player2:"12b610c2"}},
 {slug:"india-win-percentage-by-venue",title:"India men's cricket win percentage by venue",description:"Compare India’s results and win percentages at grounds around the world, with at least three matches with a result.",query:{mode:"venue",format:"all",gender:"0",team:"India",min:"3"}}
];
const clamp=(v,min,max,fallback)=>typeof v==="string"&&/^\d+$/.test(v)?Math.min(max,Math.max(min,Number(v))):fallback;
const norm=s=>String(s||"").trim().toLowerCase().replace(/[^a-z0-9 ]/g,"").replace(/\s+/g," ");
export function playerName(i,d=getData()){const [id,name]=d.players[i]||[];return aliases[id]?.[0]||name||"Unknown";}
function teamIndex(s,d){return typeof s==="string"?d.teams.indexOf(s):-1;}
function playerIndex(s,d){
 if(typeof s!=="string"||!s.trim())return -1;
 const id=d.players.findIndex(p=>p[0]===s);if(id!==-1)return id;
 const matches=d.players.flatMap(([id,name],i)=>[name,aliases[id]?.[0]].some(x=>x&&norm(x)===norm(s))?[i]:[]);
 return matches.length===1?matches[0]:-1;
}
function teamsFor(d){
 if(!playerTeams){playerTeams=new Map();for(const [f,g,y,p,t] of d.batting){if(!playerTeams.has(p))playerTeams.set(p,new Set());playerTeams.get(p).add(t);}}
 return playerTeams;
}
export function searchPlayers(q){
 const d=getData(),needle=norm(q);if(needle.length<2)return [];
 const matches=d.players.flatMap(([id,name],i)=>{const label=playerName(i,d);return norm(label).includes(needle)||norm(name).includes(needle)?[{id,name:label,index:i}]:[]});
 return matches.sort((a,b)=>Number(norm(b.name).startsWith(needle))-Number(norm(a.name).startsWith(needle))||a.name.localeCompare(b.name)).slice(0,25).map(({id,name,index})=>({id,name,teams:[...(teamsFor(d).get(index)||[])].map(t=>d.teams[t]).join(", ")}));
}
const zeroBat=()=>Array(8).fill(0);
function addBat(a,row){for(let i=0;i<7;i++)a[i]+=row[i];a[7]=Math.max(a[7],row[7]);}
export function ratio(n,d){return d>0?Math.round(n/d*100)/100:null;}
function battingStats(a){return {matches:a[0],innings:a[1],dismissals:a[2],runs:a[3],balls:a[4],hundreds:a[5],fifties:a[6],highest:a[7],average:ratio(a[3],a[2]),strikeRate:ratio(a[3]*100,a[4])};}
export function runQuery(raw={},d=getData()){
 const mode=["player","compare","average","death","venue"].includes(raw.mode)?raw.mode:"player";
 const gender=raw.gender==="1"?1:0,format=mode==="death"?2:["0","1","2"].includes(raw.format)?Number(raw.format):null;
 const from=clamp(raw.from,2001,2026,2001),to=clamp(raw.to,from,2026,2026);
 const team=teamIndex(raw.team,d),opp=teamIndex(raw.opponent,d),p=playerIndex(raw.player,d),p2=playerIndex(raw.player2,d);
 const min=clamp(raw.min,1,10000,mode==="death"?120:mode==="venue"?3:20);
 const query={mode,gender:String(gender),format:format===null?"all":String(format),from:String(from),to:String(to),min:String(min),team:team<0?"":d.teams[team],opponent:opp<0?"":d.teams[opp],player:p<0?String(raw.player||"").slice(0,100):d.players[p][0],player2:p2<0?String(raw.player2||"").slice(0,100):d.players[p2][0]};
 const playerLabel=p<0?"":playerName(p,d),player2Label=p2<0?"":playerName(p2,d);
 const coverage=d.coverage.filter(([f,g])=>g===gender&&(format===null||f===format)).map(([f,g,count,first,last])=>({format:formats[f],count,first,last}));
 const result={query,coverage,playerLabel,player2Label,rows:[],summary:[],error:null,total:0};
 if((raw.team&&team<0)||(raw.opponent&&opp<0)){result.error="Select a team from the available list.";return result;}
 if(["player","compare"].includes(mode)&&(p<0||mode==="compare"&&(p2<0||p2===p))){result.error="Choose "+(mode==="compare"?"two different players":"a player")+" from the search suggestions.";return result;}
 const match=(f,g,y,t,o)=>g===gender&&(format===null||format===f)&&y>=from&&y<=to&&(team<0||team===t)&&(opp<0||opp===o);
 if(mode==="venue"){
  if(team<0){result.error="Choose a team.";return result;}
  const map=new Map();
  for(const [f,g,y,t,v,...values] of d.venue){if(g!==gender||(format!==null&&format!==f)||y<from||y>to||t!==team)continue;const a=map.get(v)||Array(6).fill(0);values.forEach((n,i)=>a[i]+=n);map.set(v,a);}
  result.rows=[...map].map(([v,[matches,wins,losses,ties,draws,noResult]])=>({name:d.venues[v],matches,wins,losses,ties,draws,noResult,winPct:ratio(wins*100,matches-noResult)})).filter(r=>r.matches-r.noResult>=min).sort((a,b)=>b.winPct-a.winPct||b.matches-a.matches||a.name.localeCompare(b.name));
 }else if(mode==="death"){
  const map=new Map();
  for(const [g,y,pi,t,o,...values] of d.death){if(!match(2,g,y,t,o))continue;const a=map.get(pi)||[0,0,0,0];values.forEach((n,i)=>a[i]+=n);map.set(pi,a);}
  result.rows=[...map].filter(([,a])=>a[1]>=min).map(([pi,[innings,balls,runs,wickets]])=>({name:playerName(pi,d),id:d.players[pi][0],innings,balls,runs,wickets,economy:ratio(runs*6,balls),average:ratio(runs,wickets),strikeRate:ratio(balls,wickets)})).sort((a,b)=>a.economy-b.economy||b.wickets-a.wickets||b.balls-a.balls);
 }else{
  const map=new Map(),totals=new Map();
  for(const [f,g,y,pi,t,o,...values] of d.batting){
   if(!match(f,g,y,t,o)||mode==="player"&&pi!==p||mode==="compare"&&pi!==p&&pi!==p2)continue;
   const key=mode==="average"?String(pi):mode==="compare"?pi+":"+f:y+":"+f;
   const a=map.get(key)||zeroBat();addBat(a,values);map.set(key,a);
   if(mode==="player"){const b=totals.get(f)||zeroBat();addBat(b,values);totals.set(f,b);}
  }
  if(mode==="average"){
   result.rows=[...map].filter(([,a])=>a[2]>=min).map(([key,a])=>({name:playerName(Number(key),d),id:d.players[Number(key)][0],...battingStats(a)})).sort((a,b)=>b.average-a.average||b.runs-a.runs||a.name.localeCompare(b.name));
  }else if(mode==="compare"){
   result.rows=[...map].map(([key,a])=>{const [pi,f]=key.split(":").map(Number);return {name:playerName(pi,d),id:d.players[pi][0],format:formats[f],formatId:f,...battingStats(a)}}).sort((a,b)=>a.formatId-b.formatId||a.name.localeCompare(b.name));
  }else{
   result.rows=[...map].map(([key,a])=>{const [year,f]=key.split(":").map(Number);return {year,format:formats[f],...battingStats(a)}}).sort((a,b)=>b.year-a.year||a.format.localeCompare(b.format));
   result.summary=[...totals].map(([f,a])=>({format:formats[f],...battingStats(a)})).sort((a,b)=>formats.indexOf(a.format)-formats.indexOf(b.format));
  }
 }
 result.total=result.rows.length;result.rows=result.rows.slice(0,250);return result;
}
