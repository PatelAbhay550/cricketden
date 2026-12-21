const list=v=>Array.isArray(v)?v:[];
const truth=v=>v===true||v===1||v==="true"||v==="1"||v==="LIVE";
const plain=v=>String(v??"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
export function normalizeICCFormat(format){
 const s=String(format??"");
 if(/\bTest\b/i.test(s))return "Test";
 if(/\bODI\b/i.test(s))return "ODI";
 if(/\bT20(?:I| International)\b/i.test(s))return "T20I";
 if(/\bT20\b/i.test(s))return "T20";
 return s;
}
export function iccStatus(m){
 if(truth(m.is_match_ended)||truth(m.is_match_abandoned)||truth(m.recent)||/Match (Ended|Abandoned|Cancelled)/i.test(m.match_status||""))return "recent";
 if(truth(m.live))return "live";
 if(truth(m.upcoming)||/Yet to Begin/i.test(m.match_status||""))return "upcoming";
 return "other";
}
export function iccFixture(m){
 const team=side=>{
  const id=m[side+"_id"],name=m[side]||m[side+"_display_name"]||"TBC";
  return {id:id==null?null:String(id),name,short:m[side+"_short_display_name"]||m[side+"_short"]||name,logo:m[side+"_flag"]||(/^\d+$/.test(String(id))?"https://assets-icc.sportz.io/static-assets/buildv3-stg/images/teams/"+id+".png":null),scores:list(m.scores).filter(s=>id!=null?String(s.team_id)===String(id):s.team_name===name).map(s=>({runs:s.team_runs,wickets:s.team_wickets,overs:s.team_overs}))};
 };
 return {id:String(m.match_id),href:"/match/"+m.match_id,source:"Sportz.io",series:m.series_name||m.league||"Cricket",seriesId:m.series_id??null,name:m.match_number,start:typeof m.start_date==="string"?m.start_date.replace(/^(\d{2})\/(\d{2})\/(\d{4})T/,"$3-$1-$2T"):m.start_date,venue:m.venue,format:normalizeICCFormat(m.comp_type),status:iccStatus(m),description:m.match_result||m.current_status_message||m.match_status,teams:[team("teama"),team("teamb")]};
}
export function normalizeICCInnings(sc){
 const teams=sc?.Teams||{},name=(id,team)=>teams[team]?.Players?.[id]?.Name_Full||String(id??"—");
 return list(sc?.Innings).map(i=>{
  const player=id=>name(id,i.Battingteam);
  const partnership=p=>({runs:p.Runs,balls:p.Balls,wicket:p.ForWicket,batters:list(p.Batsmen).map(b=>({id:String(b.Batsman),name:player(b.Batsman),runs:b.Runs,balls:b.Balls}))});
  return {name:teams[i.Battingteam]?.Name_Full||"Innings",runs:i.Total,wickets:i.Wickets,overs:i.Overs,batters:list(i.Batsmen).map(b=>({id:String(b.Batsman),name:player(b.Batsman),dismissal:b.Howout,runs:b.Runs,balls:b.Balls,fours:b.Fours,sixes:b.Sixes,sr:b.Strikerate,dots:b.Dots})),bowlers:list(i.Bowlers).map(b=>({id:String(b.Bowler),name:name(b.Bowler,i.Bowlingteam),overs:b.Overs,maidens:b.Maidens,runs:b.Runs,wickets:b.Wickets,econ:b.Economyrate,dots:b.Dots})),partnerships:list(i.Partnerships).map(partnership),currentPartnership:i.Partnership_Current&&typeof i.Partnership_Current==="object"?partnership(i.Partnership_Current):null,fallOfWickets:list(i.FallofWickets).map(w=>({name:player(w.Batsman),score:w.Score,wicket:w.Wicket_No,overs:w.Overs})),extras:{byes:i.Byes,legByes:i.Legbyes,wides:i.Wides,noBalls:i.Noballs,penalty:i.Penalty}};
 });
}
export function normalizeICCBall(b){
 if(!b||!truth(b.Isball)||!b.Over||!b.Batsman_Name||!b.Bowler_Name)return null;
 const speed=String(b.Ball_Speed??"").match(/^\s*(\d+(?:\.\d+)?)\s*kph\s*$/i);
 return {id:String(b.UID??b.Id??b.Over),Over:b.Over,Bowler_Name:b.Bowler_Name,Batsman_Name:b.Batsman_Name,Runs:b.Runs,Ball_Event:truth(b.Iswicket)?"W":b.Detail||"",Commentary:plain(b.Commentary),score:b.Score||b.Summary?.Score||null,speedKph:speed&&Number(speed[1])>0?Number(speed[1]):null,shotType:b.Shot_Type||null,ballNumber:b.Ball_Number??null,nonStriker:b.Non_Striker_Name||null};
}
