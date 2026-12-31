const list=v=>Array.isArray(v)?v:[];
const str=v=>v==null?"":String(v).trim();
const n=v=>v==null||str(v)===""||!/^\d+$/.test(str(v))?null:Number(v);
const key=v=>str(v).toLowerCase().replace(/[^a-z0-9]/g,"");
const name=p=>str(p?.name)||"Unknown player";
const number=v=>n(v)===null?"—":String(n(v));
const ordinal=i=>["First","Second","Third","Fourth"][i-1]||"Innings "+i;
const didNotBat=p=>/^(?:did not bat|yet to bat|dnb|absent(?: hurt)?|not batted)\b/i.test(str(p.dismissal));
export function matchSummary(match){
 const teams=list(match?.teams),counts=new Map();
 const innings=list(match?.innings).map((i,index)=>{
  const identity=key(i.name);
  const team=teams.find(t=>identity&&(key(t.name)===identity||key(t.short)===identity));
  const teamName=str(team?.name)||str(i.name)||"Innings "+(index+1);
  const group=key(team?.id)||key(teamName),sequence=(counts.get(group)||0)+1;counts.set(group,sequence);
  const teamIndex=team?teams.indexOf(team):index%2;
  const short=str(team?.short)||teamName.split(/\s+/).map(x=>x[0]).join("").slice(0,3);
  const batters=list(i.batters).filter(p=>!didNotBat(p)&&n(p.runs)!==null).slice().sort((a,b)=>n(b.runs)-n(a.runs)||(n(a.balls)??Infinity)-(n(b.balls)??Infinity)).slice(0,4).map(p=>({name:name(p),runs:number(p.runs)+(/^not out\b/i.test(str(p.dismissal))?"*":""),balls:number(p.balls)}));
  const bowlers=list(i.bowlers).filter(p=>n(p.wickets)!==null&&n(p.runs)!==null&&!(str(p.overs)==="0"&&n(p.wickets)===0&&n(p.runs)===0)).slice().sort((a,b)=>n(b.wickets)-n(a.wickets)||n(a.runs)-n(b.runs)).slice(0,4).map(p=>({name:name(p),figures:number(p.wickets)+"–"+number(p.runs),overs:str(p.overs)||"—"}));
  const runs=n(i.runs),wickets=n(i.wickets);
  return {teamName,short,teamIndex,sequence,label:ordinal(sequence)+" innings",score:runs===null?"—":wickets===null?String(runs):runs+"/"+wickets,overs:str(i.overs),batters,bowlers};
 });
 const date=match?.start?new Date(match.start):null;
 const day=date&&!Number.isNaN(+date)?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}).format(date):"";
 return {title:"MATCH SUMMARY",series:str(match?.series)||"Cricket",matchName:str(match?.name),venue:str(match?.venue),date:day,status:({live:"LIVE",recent:"RESULT",upcoming:"UPCOMING"})[match?.status]||"MATCH",result:str(match?.description)||"Result not available",source:str(match?.source),innings,filename:"cricketden-match-"+(str(match?.id).replace(/[^a-zA-Z0-9_-]/g,"")||"summary")+".png"};
}
export const SUMMARY_WIDTH=1200;
const M=36, HEADER=150, GAP=15, PANEL=244, FOOTER=104;
export function summaryHeight(model){return HEADER+Math.max(1,model.innings.length)*(PANEL+GAP)+FOOTER+M;}
const C={bg:"#0c1720",card:"#172632",rule:"#344552",muted:"#9fb1be",white:"#f3f7f8",teal:"#51e5c1",gold:"#f4bb67"};
function font(ctx,size,weight){ctx.font=weight+" "+size+"px Arial, Helvetica, sans-serif";}
function text(ctx,v,x,y,{size=26,weight=500,color=C.white,align="left",width=Infinity,min=17}={}){
 let t=str(v);font(ctx,size,weight);
 while(size>min&&ctx.measureText(t).width>width){font(ctx,--size,weight);}
 if(ctx.measureText(t).width>width){while(t.length>1&&ctx.measureText(t+"…").width>width)t=t.slice(0,-1);t+="…";}
 ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(t,x,y);
}
function rect(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function rule(ctx,x1,y1,x2,y2,color=C.rule){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();}
function poly(ctx,points,fill){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function wrap(ctx,value,width,maxLines=2){
 font(ctx,28,700);const words=str(value).split(/\s+/),lines=[];let line="";
 for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>width&&line){lines.push(line);line=word;}else line=next;}
 if(line)lines.push(line);if(lines.length>maxLines){lines[maxLines-1]=lines.slice(maxLines-1).join(" ");lines.length=maxLines;}return lines;
}
export function drawMatchSummary(ctx,model){
 const width=SUMMARY_WIDTH,height=summaryHeight(model);
 ctx.clearRect(0,0,width,height);
 const base=ctx.createLinearGradient(0,0,width,height);base.addColorStop(0,"#091820");base.addColorStop(1,"#182734");rect(ctx,0,0,width,height,base);
 // Original CricketDen visual identity: geometric, not a copy of broadcaster artwork.
 poly(ctx,[[width-405,0],[width,0],[width,HEADER],[width-480,HEADER]],"#142a35");
 poly(ctx,[[width-242,0],[width-214,0],[width-289,HEADER],[width-317,HEADER]],"#244550");
 poly(ctx,[[width-58,0],[width-24,0],[width-99,HEADER],[width-133,HEADER]],"#264b53");
 rect(ctx,M,28,7,76,C.teal);
 text(ctx,"MATCH SUMMARY",M+24,56,{size:49,weight:900,width:760,min:30});
 text(ctx,[model.series,model.matchName!==model.series?model.matchName:""].filter(Boolean).join("  ·  "),M+24,95,{size:24,weight:600,width:780,color:"#d2dee4"});
 text(ctx,[model.venue,model.date].filter(Boolean).join("  ·  "),M+24,121,{size:21,width:810,color:C.muted});
 text(ctx,"CRICKETDEN",width-M,42,{size:24,weight:900,align:"right",color:C.teal,width:240});
 text(ctx,model.status,width-M,78,{size:18,weight:700,align:"right",color:model.status==="LIVE"?C.gold:C.muted});
 rule(ctx,M,HEADER-10,width-M,HEADER-10,"#3b5562");
 if(!model.innings.length){text(ctx,"Scorecard not available",width/2,HEADER+PANEL/2,{align:"center",size:30,color:C.muted});}
 model.innings.forEach((i,index)=>{
  const y=HEADER+index*(PANEL+GAP),x=M,w=width-2*M,accent=i.teamIndex%2?C.gold:C.teal;
  rect(ctx,x,y,w,PANEL,C.card);rect(ctx,x,y,5,PANEL,accent);rect(ctx,x+5,y,w-5,67,"#203440");
  rect(ctx,x+18,y+16,72,35,accent);
  text(ctx,i.short.toUpperCase(),x+54,y+34,{size:19,weight:900,color:"#14212a",align:"center",width:64,min:12});
  text(ctx,i.teamName.toUpperCase(),x+106,y+28,{size:31,weight:800,width:590,min:19,color:accent});
  text(ctx,i.label.toUpperCase()+(i.overs?"  ·  "+i.overs+" OVERS":""),x+107,y+51,{size:15,weight:600,width:595,color:"#b9c9d1"});
  text(ctx,i.score,x+w-19,y+34,{size:46,weight:900,align:"right",width:360,min:26});
  const divider=x+w/2;
  rule(ctx,divider,y+82,divider,y+PANEL-16);
  text(ctx,"BATTING",x+22,y+89,{size:15,weight:800,color:C.muted});
  text(ctx,"RUNS",divider-93,y+89,{size:14,weight:700,align:"right",color:C.muted});
  text(ctx,"BALLS",divider-20,y+89,{size:14,weight:700,align:"right",color:C.muted});
  text(ctx,"BOWLING",divider+22,y+89,{size:15,weight:800,color:C.muted});
  text(ctx,"W–R",x+w-20,y+89,{size:14,weight:700,align:"right",color:C.muted});
  for(let r=0;r<4;r++){
   const rowY=y+121+r*32,b=i.batters[r],bo=i.bowlers[r];
   if(r>0)rule(ctx,x+21,rowY-16,divider-20,rowY-16,"#263845");
   if(r>0)rule(ctx,divider+20,rowY-16,x+w-20,rowY-16,"#263845");
   if(b){text(ctx,b.name,x+22,rowY,{size:25,weight:600,width:divider-x-155,min:16});text(ctx,b.runs,divider-93,rowY,{size:29,weight:800,align:"right",width:70,min:18});text(ctx,b.balls,divider-20,rowY,{size:22,align:"right",color:"#c8d5db",width:64,min:16});}
   else if(r===0)text(ctx,"Not available",x+22,rowY,{size:20,color:C.muted});
   if(bo){text(ctx,bo.name,divider+22,rowY,{size:25,weight:600,width:w/2-150,min:16});text(ctx,bo.figures,x+w-20,rowY,{size:29,weight:800,align:"right",width:133,min:18});}
   else if(r===0)text(ctx,"Not available",divider+22,rowY,{size:20,color:C.muted});
  }
 });
 const y=HEADER+Math.max(1,model.innings.length)*(PANEL+GAP);
 rect(ctx,M,y,width-2*M,72,"#dcece8");
 const lines=wrap(ctx,model.result,width-2*M-36,2);
 lines.forEach((s,j)=>text(ctx,s,width/2,y+36+(j-(lines.length-1)/2)*29,{size:27,weight:800,align:"center",color:"#142b30",width:width-2*M-36}));
 text(ctx,model.source?"Source: "+model.source:"Match data as available",M,y+92,{size:15,color:C.muted,width:650});
 text(ctx,"cricketden.vercel.app",width-M,y+92,{size:15,weight:700,color:C.teal,align:"right",width:350});
}
