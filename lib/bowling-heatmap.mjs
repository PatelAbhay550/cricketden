export const LENGTHS = ["Full toss","Yorker","Full","Good length","Short of good length","Short"];
export const LINES = ["Wide outside off","Outside off","On the stumps","Down leg","Wide down leg"];
const lengthMap = {FULL_TOSS:0,YORKER:1,FULL:2,FULL_LENGTH:2,GOOD_LENGTH:3,SHORT_OF_A_GOOD_LENGTH:4,BACK_OF_A_LENGTH:4,SHORT:5,SHORT_LENGTH:5};
const lineMap = {WIDE_OUTSIDE_OFFSTUMP:0,WIDE_OUTSIDE_OFF_STUMP:0,OUTSIDE_OFFSTUMP:1,OUTSIDE_OFF_STUMP:1,ON_THE_STUMPS:2,ON_STUMPS:2,DOWN_LEG:3,OUTSIDE_LEGSTUMP:3,WIDE_DOWN_LEG:4,WIDE_OUTSIDE_LEGSTUMP:4};
const key = v=>String(v??"").trim().toUpperCase().replace(/[^A-Z0-9]+/g,"_");
const array = v=>Array.isArray(v)?v:[];
const finite = v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const text = v=>typeof v==="string"?v:"";
const matchRule=(s,rules)=>rules.find(([r])=>r.test(s))?.[1];
export function classifyDelivery(b){
 const rawLine=b.pitchLine??b.PitchLine,rawLength=b.pitchLength??b.PitchLength;
 const s=text(b.Commentary).toLowerCase();
 // Conservative explicit language only; ambiguous deliveries stay unmapped.
 const length=rawLength!=null?lengthMap[key(rawLength)]:matchRule(s,[
  [/\bfull toss\b/,0],[/\byorker\b/,1],[/\b(?:back of (?:a |the )?length|short of (?:a )?good length|hard length)\b/,4],
  [/\bgood length\b/,3],[/\b(?:full length|full ball|full delivery|overpitched|half.volley)\b|^full(?:,| outside| on| and)/,2],
  [/\b(?:short ball|short delivery|short.pitched|bouncer)\b|^short(?:,| outside| on| and)/,5]
 ]);
 const line=rawLine!=null?lineMap[key(rawLine)]:matchRule(s,[
  [/\b(?:wide outside|way outside|well outside) (?:the )?off\b/,0],[/\boutside (?:the )?off(?: stump)?\b/,1],
  [/\b(?:wide down|well down) (?:the )?leg\b/,4],[/\b(?:down|outside) (?:the )?leg(?: stump)?\b/,3],
  [/\b(?:on|at) (?:the )?stumps\b|\b(?:on|at) middle stump\b|\bstump.to.stump\b/,2]
 ]);
 return {line,length,structured:rawLine!=null&&rawLength!=null&&line!==undefined&&length!==undefined};
}
// Coordinates are accepted only when the supplying dataset explicitly declares
// an orientation and unit. Raw wagon coordinates are never used as pitch data.
export function measuredPitch(b){
 const p=b?.pitchCoordinates;
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 let x=p.x,y=p.y;
 if(p.system==="meters-striker-to-bowler"){x=x/3.05+.5;y=y/20.12;}
 else if(p.system!=="pitch-normalized")return null;
 if(x<0||x>1||y<0||y>1)return null;
 return {x,y};
}
export function deliveryOutcome(b){
 const event=String(b.Ball_Event??"").toUpperCase();
 const raw=b.totalRuns??b.Runs;
 const runs=typeof raw==="string"&&/^\d+$/.test(raw)?Number(raw):raw;
 if(b.isWicket===true||event==="W"||event==="WICKET")return "wicket";
 if(b.isFour===true||b.isSix===true||[4,6].includes(b.batsmanRuns)||(!Number.isFinite(b.batsmanRuns)&&["4","6"].includes(event)))return "boundary";
 if(runs===0)return "dot";
 if(finite(runs)&&runs>0)return "runs";
 return "unknown";
}
export function deliveryGrid(balls){
 const cells=Array.from({length:6},()=>Array.from({length:5},()=>({balls:0,runs:0,wickets:0,knownRuns:0})));
 let mapped=0,structured=0;
 const markers=[];
 for(const b of balls){
  const c=classifyDelivery(b),position=measuredPitch(b),outcome=deliveryOutcome(b);
  const categorical=c.line!==undefined&&c.length!==undefined;
  if(position||categorical)markers.push({line:c.line,length:c.length,position,outcome,ball:String(b.oversActual??b.Over??b.ballNumber??"—"),bowler:b.Bowler_Name??"",batter:b.Batsman_Name??""});
  if(!categorical)continue;
  const cell=cells[c.length][c.line];cell.balls++;mapped++;if(c.structured)structured++;
  const raw=b.totalRuns??b.Runs;const n=typeof raw==="string"&&/^\d+$/.test(raw)?Number(raw):raw;
  if(finite(n)){cell.runs+=n;cell.knownRuns++;}
  if(outcome==="wicket")cell.wickets++;
 }
 return {cells,mapped,structured,total:balls.length,markers};
}
export function aggregateGrid(entries){
 const cells=Array.from({length:6},()=>Array.from({length:5},()=>({balls:0,runs:0,wickets:0,knownRuns:0})));
 let mapped=0;
 for(const e of entries){
  if(!Number.isInteger(e.line)||!Number.isInteger(e.length)||e.line<1||e.line>5||e.length<1||e.length>6||!finite(e.balls))continue;
  const c=cells[e.length-1][e.line-1];c.balls+=e.balls;mapped+=e.balls;
  if(finite(e.runs)){c.runs+=e.runs;c.knownRuns+=e.balls;}
  if(finite(e.wickets))c.wickets+=e.wickets;
 }
 return {cells,mapped,structured:mapped,total:mapped};
}
export function parseHeatmapImport(input){
 const content=input?.props?.appPageProps?.data?.content??input?.content??input;
 const names=new Map();
 for(const i of array(content?.innings)) for(const p of [...array(i.inningBowlers),...array(i.inningBatsmen)]){
  const player=p.player;if(player?.id!=null)names.set(String(player.id),player.longName??player.name??String(player.id));
 }
 const aggregate=array(content?.bowlersPerformance).filter(p=>p?.player&&(Array.isArray(p.lhbPitchMap)||Array.isArray(p.rhbPitchMap))).map(p=>({
  name:String(p.player.longName??p.player.name??p.player.id??"Unknown"),left:array(p.lhbPitchMap),right:array(p.rhbPitchMap)
 }));
 const raw=Array.isArray(content)?content:[...array(content?.comments),...array(content?.recentBallCommentary?.ballComments),...array(content?.innings).flatMap(i=>array(i.inningOvers).flatMap(o=>array(o.balls)))];
 const seen=new Set(),balls=[];
 for(const b of raw){
  if(!b||typeof b!=="object"||((b.pitchLine==null||b.pitchLength==null)&&!measuredPitch(b)))continue;
  const id=b.id??b._uid??b.oversUnique;const unique=id==null?null:String(b.inningNumber??"")+":"+id;
  if(unique!=null&&seen.has(unique))continue;if(unique!=null)seen.add(unique);
  balls.push({...b,Bowler_Name:text(b.Bowler_Name)||names.get(String(b.bowlerPlayerId))||String(b.bowlerPlayerId??"Unknown"),Batsman_Name:text(b.Batsman_Name)||names.get(String(b.batsmanPlayerId))||String(b.batsmanPlayerId??"Unknown")});
 }
 if(!balls.length&&!aggregate.length)throw new Error("No supported line-and-length deliveries or bowling grids found.");
 return {balls,aggregate};
}

