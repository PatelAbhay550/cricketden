const ICC = "https://assets-icc.sportz.io/cricket/v1";
const FC = "https://www.fancode.com/graphql";
const clientId = "tPZJbRgIub3Vua93/DWtyQ==";
const dateInIndia = (days=0) => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+days*86400000));
const list = v=>Array.isArray(v)?v:[];
const plain = v=>String(v??"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
export const isLive = v=>v===true||v===1||v==="true"||v==="1"||v==="LIVE";
const score = (runs,wickets,overs)=>({runs,wickets,overs});
const status = s=>s==="LIVE"||s==="IN_PROGRESS"?"live":s==="COMPLETED"||s==="ENDED"||s==="RESULT"||s==="FINISHED"?"recent":s==="UPCOMING"||s==="SCHEDULED"||s==="NOT_STARTED"?"upcoming":"other";
async function request(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(10000),next:{revalidate:30}});if(!r.ok)throw new Error("Feed HTTP "+r.status);return r.json();}
async function fc(op,query,variables){const j=await request(FC,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({operationName:op,query,variables})});if(j.errors?.length||!j.data)throw new Error("FanCode feed unavailable");return j.data;}
async function icc(path,params){const q=new URLSearchParams({client_id:clientId,feed_format:"json",lang:"en",...params});return (await request(ICC+path+"?"+q)).data;}
async function attempt(fn,fallback){try{return await fn()}catch(e){console.warn("Cricket feed unavailable:",e.message);return fallback;}}
export async function getICCFixtures(from=-2,to=5){
 const data=await icc("/schedule",{from_date:dateInIndia(from).replaceAll("-",""),to_date:dateInIndia(to).replaceAll("-",""),is_deleted:"false",is_live:"true",is_recent:"true",is_upcoming:"true",pagination:"false",timezone:"0530"});
 return list(data?.matches);
}
function iccTeam(m,side){const label=m[side+"_display_name"]||m[side]||"TBC";return {name:m[side]||label,short:label,logo:m[side+"_flag"],scores:list(m.scores).filter(s=>s.team_display_name===label||s.team_name===m[side]).map(s=>score(s.team_runs,s.team_wickets,s.team_overs))}}
function iccDate(value){return typeof value==="string"?value.replace(/^(\d{2})\/(\d{2})\/(\d{4})T/, "$3-$1-$2T"):value;}
function iccCard(m){return {id:String(m.match_id),href:"/match/"+m.match_id,source:"Sportz.io",series:m.series_name||m.league||"Cricket",name:m.match_number,start:iccDate(m.start_date),venue:m.venue,format:m.comp_type,status:isLive(m.live)?"live":isLive(m.upcoming)?"upcoming":m.match_status==="Match Ended"||m.match_result?"recent":"other",description:m.match_result||m.match_status,teams:[iccTeam(m,"teama"),iccTeam(m,"teamb")]};}
function fcTeam(s){return {name:s.name||s.shortName||"TBC",short:s.shortName||s.name,logo:s.flag?.src||s.logo,scores:list(s.cricketScore).map(x=>score(x.runs,x.wickets,x.overs))};}
function fcCard(m,tour){return {id:String(m.id),href:"/fancode/"+m.id,source:"FanCode",series:tour?.name||m.tour?.name||"Cricket",name:m.name,start:m.startTime,venue:m.venue,format:m.format,status:status(m.status),description:m.scorecard?.cricketScore?.description,teams:list(m.squads||m.teams).map(fcTeam)};}
const scheduleQuery=`query FetchScheduleData($filter:ScheduleFilterInput!){fetchScheduleData(filter:$filter){edges{date tours{tour{id name} matches{id name status startTime format venue squads{name shortName flag{src} cricketScore{runs wickets overs}} scorecard{cricketScore{description}}}}}}}`;
const liveQuery=`query HomePageLiveNowMatches($filter:CasaMatchesFilter!){homePageLiveNowMatches(filter:$filter){edges{match{id name startTime teams{id name shortName logo} sport{slug}} status{status matchDesc liveDesc} tour{name} features{format}}}}`;
export async function getFixtureDirectory(){
 const dates=[-1,0,1,2,3,4,5].map(dateInIndia);
 const settled=await Promise.allSettled([getICCFixtures(-5,5),fc("HomePageLiveNowMatches",liveQuery,{filter:{collectionId:19195735,segmentId:47026}}),...dates.map(d=>fc("FetchScheduleData",scheduleQuery,{filter:{slug:"cricket",dateRange:{fromDate:d,toDate:d}}}))]);
 const iccMatches=settled[0].status==="fulfilled"?settled[0].value.map(iccCard):[];
 const fcs=new Map();
 for(const day of settled.slice(2))if(day.status==="fulfilled")for(const edge of list(day.value.fetchScheduleData?.edges))for(const t of list(edge.tours))for(const m of list(t.matches))fcs.set(String(m.id),fcCard(m,t.tour));
 if(settled[1].status==="fulfilled")for(const edge of list(settled[1].value.homePageLiveNowMatches?.edges)){if(edge.match?.sport?.slug!=="cricket"||edge.status?.status!=="LIVE")continue;const key=String(edge.match.id);if(fcs.has(key))continue;fcs.set(key,{...fcCard({...edge.match,status:"LIVE",format:edge.features?.format},edge.tour),description:edge.status?.liveDesc});}
 const key=m=>{const teams=m.teams.map(t=>String(t.name||"").toLowerCase().replace(/[^a-z0-9]/g,"")).sort();const date=new Date(m.start);return teams.length===2&&teams.every(Boolean)&&!isNaN(+date)?teams.join("|")+"|"+date.toISOString().slice(0,10):null;};
 const seen=new Set(iccMatches.map(key).filter(Boolean));const combined=[...iccMatches,...[...fcs.values()].filter(m=>!key(m)||!seen.has(key(m)))];
 return {matches:combined,errors:settled.filter(x=>x.status==="rejected").length};
}
const scoreQuery=`query CricketScorecardQuery($matchId:Int!){match:matchWithScores(id:$matchId){id name status startTime format venue tour{name} squads{name shortName flag{src} cricketScore{runs wickets overs status}} scorecard{cricketScore{description currentRunRate requiredRunRate innings{number runs wickets overs battingTeamShortName batsmen{name attributes{runs balls fours sixes strikeRate} description status} bowlers{name attributes{overs maiden runs wickets econ}}}}}}}`;
const commentaryQuery=`query CricketCommentaryQuery($matchId:Int!,$lastRecordId:String!,$commentaryBatch:String){commentary(id:$matchId,lastRecordId:$lastRecordId,commentaryBatch:$commentaryBatch){id type header moment{... on Ball{value ballDetail displayNo ballNo} ... on RawContent{value}} content{... on RawContent{value}}}}`;
function fcDelivery(r){if(r.type!=="BALL"||!r.moment||!r.header)return null;const [bowler,batter]=r.header.split(/\s+to\s+/i);const value=String(r.moment.ballDetail||r.moment.value||"");const description=plain(list(Array.isArray(r.content)?r.content:[r.content]).map(c=>c?.value).filter(Boolean).join(" "));return {Over:r.moment.displayNo??r.moment.ballNo,Bowler_Name:bowler,Batsman_Name:batter,Runs:/^\d+$/.test(value)?Number(value):null,Ball_Event:value==="W"?"Wicket":value,Commentary:description};}
export async function getFCMatch(id){if(!/^\d+$/.test(String(id)))return null;const data=await attempt(()=>fc("CricketScorecardQuery",scoreQuery,{matchId:Number(id)}),null);const m=data?.match;if(!m)return null;const c=m.scorecard?.cricketScore;const live=status(m.status)==="live";const commentary=live||status(m.status)==="recent"?await attempt(()=>fc("CricketCommentaryQuery",commentaryQuery,{matchId:Number(id),lastRecordId:"",commentaryBatch:"RECENT"}),null):null;
 const model=fcCard(m,m.tour);const innings=list(c?.innings).map(i=>({name:i.battingTeamShortName||"Innings "+i.number,runs:i.runs,wickets:i.wickets,overs:i.overs,batters:list(i.batsmen).map(b=>({name:b.name,dismissal:b.description||b.status,runs:b.attributes?.runs,balls:b.attributes?.balls,fours:b.attributes?.fours,sixes:b.attributes?.sixes,sr:b.attributes?.strikeRate})),bowlers:list(i.bowlers).map(b=>({name:b.name,overs:b.attributes?.overs,maidens:b.attributes?.maiden,runs:b.attributes?.runs,wickets:b.attributes?.wickets,econ:b.attributes?.econ}))}));
 return {...model,innings,commentary:list(commentary?.commentary).map(fcDelivery).filter(Boolean),currentInning:innings.at(-1)?innings.length:undefined,runRate:c?.currentRunRate,requiredRate:c?.requiredRunRate,description:c?.description||model.description};
}
export async function getICCMatch(id){if(!/^\d+$/.test(String(id)))return null;const fixtures=await attempt(()=>getICCFixtures(-31,31),[]);const m=fixtures.find(x=>String(x.match_id)===String(id));if(!m)return null;const model=iccCard(m),inning=m.current_innings;
 const [sc,com]=await Promise.all([attempt(()=>icc("/game/scorecard",{game_id:id}),null),inning?attempt(()=>icc("/game/commentary",{game_id:id,inning:String(inning),page_number:"1",page_size:"20"}),null):null]);
 const teams=sc?.Teams||{},name=(id,team)=>teams[team]?.Players?.[id]?.Name_Full||String(id??"—");
 const innings=list(sc?.Innings).map(i=>({name:teams[i.Battingteam]?.Name_Full||"Innings",runs:i.Total,wickets:i.Wickets,overs:i.Overs,batters:list(i.Batsmen).map(b=>({name:name(b.Batsman,i.Battingteam),dismissal:b.Howout,runs:b.Runs,balls:b.Balls,fours:b.Fours,sixes:b.Sixes,sr:b.Strikerate})),bowlers:list(i.Bowlers).map(b=>({name:name(b.Bowler,i.Bowlingteam),overs:b.Overs,maidens:b.Maidens,runs:b.Runs,wickets:b.Wickets,econ:b.Economyrate}))}));
 return {...model,innings,commentary:list(com?.Commentary).filter(b=>b.Over!=null&&b.Batsman_Name&&b.Bowler_Name).map(b=>({...b,Commentary:plain(b.Commentary)})),currentInning:inning,runRate:list(m.scores).at(-1)?.run_rate,award:m.award?.[0]?.player_name};
}
