// Perspective ground-plane renderer; all categorical placement is schematic.
// Coordinates in the plot are normalized pitch coordinates, not pixels from a wagon wheel.
export const W=800,H=552;
export const OUTCOMES={
 dot:{label:"Dot",color:"#e34f47"},runs:{label:"Runs",color:"#589dff"},boundary:{label:"Boundary",color:"#f3c847"},wicket:{label:"Wicket",color:"#f2f5f7"},unknown:{label:"Unknown",color:"#a7b0b9"}
};
const rowEdges=[-.16,0,.14,.37,.58,.76,1];
export function projectPitch(x,y){
 const t=y/(1.48-.48*y);
 return [400+(x-.5)*(232+306*t),133+355*t];
}
export function pitchCell(line,length){const a=line/5,b=(line+1)/5,c=rowEdges[length],d=rowEdges[length+1];return [projectPitch(a,c),projectPitch(b,c),projectPitch(b,d),projectPitch(a,d)];}
const center=p=>[p.reduce((n,x)=>n+x[0],0)/p.length,p.reduce((n,x)=>n+x[1],0)/p.length];
const path=(ctx,p)=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};
const polygon=(ctx,p,fill,stroke,width=1)=>{path(ctx,p);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}};
const line=(ctx,a,b,color,width=1)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
const quad=(a,b,c,d)=>[projectPitch(a,c),projectPitch(b,c),projectPitch(b,d),projectPitch(a,d)];
function rng(seed){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function label(ctx,message,x,y,size=13,color="#f6faf4",align="left",weight=600){
 ctx.font=weight+" "+size+"px system-ui, sans-serif";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(message,x,y);
}
function texture(ctx,points,count,grass){
 ctx.save();path(ctx,points);ctx.clip();const r=rng(grass?1234:8527);
 for(let i=0;i<count;i++){const x=r()*W,y=r()*H;ctx.fillStyle=grass?(i%3?"rgba(199,223,118,.16)":"rgba(8,38,19,.22)"):(i%3?"rgba(255,233,178,.21)":"rgba(89,53,22,.16)");ctx.fillRect(x,y,r()*3+.5,r()*1.5+.35);}
 ctx.restore();
}
function stumps(ctx,y){
 const [cx,cy]=projectPitch(.5,y),near=y>0.5,s=near?1.25:.83;
 ctx.save();ctx.globalAlpha=near?.78:1;ctx.fillStyle="rgba(13,23,14,.30)";ctx.beginPath();ctx.ellipse(cx+12*s,cy+4*s,24*s,5*s,.12,0,Math.PI*2);ctx.fill();
 for(const dx of [-8,0,8]){const x=cx+dx*s;const g=ctx.createLinearGradient(x-2*s,0,x+2*s,0);g.addColorStop(0,"#a89879");g.addColorStop(.35,"#fff6d6");g.addColorStop(1,"#c1b49a");ctx.strokeStyle=g;ctx.lineWidth=4*s;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,cy);ctx.lineTo(x,cy-32*s);ctx.stroke();}
 line(ctx,[cx-10*s,cy-32*s],[cx+10*s,cy-32*s],"#f6e9c9",3*s);ctx.restore();
}
function ball(ctx,x,y,r,color){
 ctx.fillStyle="rgba(5,12,6,.45)";ctx.beginPath();ctx.ellipse(x+2,y+3,r+2,r*.73,.1,0,Math.PI*2);ctx.fill();
 const g=ctx.createRadialGradient(x-r*.35,y-r*.4,.6,x,y,r);g.addColorStop(0,"#ffffff");g.addColorStop(.27,color);g.addColorStop(1,"#263026");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="rgba(12,20,14,.6)";ctx.lineWidth=.5;ctx.stroke();
}
function pointIn(p,x,y){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
export function hitPitch(hits,x,y){return [...hits].reverse().find(h=>h.radius?Math.hypot(x-h.x,y-h.y)<=h.radius:pointIn(h.points,x,y));}
export function drawPitch(ctx,{data,metric="balls",markers=true,selected=null,aggregate=false}){
 ctx.clearRect(0,0,W,H);
 const field=ctx.createLinearGradient(0,0,0,H);field.addColorStop(0,"#536b37");field.addColorStop(.45,"#49733c");field.addColorStop(1,"#345831");ctx.fillStyle=field;ctx.fillRect(0,0,W,H);
 for(let i=0;i<7;i++){const v=i*.16;polygon(ctx,quad(-4,5,v-.24,v-.16),i%2?"rgba(15,48,24,.12)":"rgba(214,235,137,.08)");}
 texture(ctx,[[0,0],[W,0],[W,H],[0,H]],21000,true);
 // Surrounding square and playing strip.
 polygon(ctx,quad(-.20,1.20,-.10,1.09),"#657744");
 const strip=quad(0,1,-.09,1.06),soil=ctx.createLinearGradient(0,110,0,530);soil.addColorStop(0,"#b6a17c");soil.addColorStop(.65,"#c3ad7f");soil.addColorStop(1,"#aa9167");polygon(ctx,strip,soil,"rgba(92,73,45,.55)",1.5);
 texture(ctx,strip,39000,false);
 // Full toss occupies an explicitly separate strip: it is not a bounce location.
 const zones=["rgba(113,141,152,.30)","rgba(230,201,100,.23)","rgba(101,167,112,.20)","rgba(211,119,61,.23)","rgba(138,131,190,.19)","rgba(98,113,156,.22)"];
 for(let r=0;r<6;r++)polygon(ctx,quad(0,1,rowEdges[r],rowEdges[r+1]),zones[r]);
 polygon(ctx,quad(.465,.535,0,1),"rgba(245,244,205,.20)");
 // Ground markings (crease, return lines, stump line).
 for(const v of [-.015,.065,.94,1.015])line(ctx,projectPitch(-.085,v),projectPitch(1.085,v),"rgba(255,255,241,.95)",v===.065||v===.94?2.6:1.6);
 for(const u of [.14,.86]){line(ctx,projectPitch(u,-.015),projectPitch(u,.125),"#f4f1df",2);line(ctx,projectPitch(u,.88),projectPitch(u,1.015),"#f4f1df",2);}
 for(let i=1;i<5;i++)line(ctx,projectPitch(i/5,0),projectPitch(i/5,1),"rgba(245,244,221,.25)",.75);
 for(let i=1;i<6;i++)line(ctx,projectPitch(0,rowEdges[i]),projectPitch(1,rowEdges[i]),"rgba(248,246,221,.38)",1);
 const max=Math.max(1,...data.cells.flat().map(c=>c[metric]||0));const hits=[];
 const rowNames=["FULL TOSS","YORKER","FULL","GOOD LENGTH","BACK OF LENGTH","SHORT"];
 for(let r=0;r<6;r++){
  const p=quad(0,1,rowEdges[r],rowEdges[r+1]),[_,y]=center(p);
  const x=p[0][0]-16;
  label(ctx,rowNames[r],Math.max(x,92),y,11,"#f3f3e1","right",700);
  for(let c=0;c<5;c++){
   const cell=data.cells[r][c],points=pitchCell(c,r),[cx,cy]=center(points),value=cell[metric]||0,active=selected?.line===c&&selected?.length===r;
   if(value){const strength=Math.pow(value/max,.7);polygon(ctx,points,"rgba(7,102,105,"+(.22+.57*strength)+")",active?"#fff4a6":"rgba(209,255,228,.38)",active?2:1);}
   else if(active)polygon(ctx,points,"rgba(255,255,255,.12)","#fff4a6",2);
   if(value&&!markers||value&&aggregate){label(ctx,String(value),cx,cy,r<3?14:17,"#ffffff","center",800);}
   if(cell.balls||active)hits.push({points,line:c,length:r,cell});
  }
 }
 // View-space categorical arrangements never imply sub-zone coordinates.
 if(markers&&!aggregate){
  for(let r=0;r<6;r++)for(let c=0;c<5;c++){
   const group=(data.markers||[]).filter(m=>!m.position&&m.line===c&&m.length===r);if(!group.length)continue;
   const points=pitchCell(c,r),[cx,cy]=center(points),width=Math.abs(points[1][0]-points[0][0]),height=Math.abs(points[3][1]-points[0][1]);
   const radius=Math.max(2.2,Math.min(5.6,height/4.3,width/9));
   const cols=Math.max(1,Math.floor((width-7)/(radius*2.25))),rows=Math.max(1,Math.floor((height-4)/(radius*2.25))),capacity=cols*rows;
   const visible=group.slice(0,Math.max(1,capacity-(group.length>capacity?1:0)));
   const nRows=Math.ceil((visible.length+(group.length>capacity?1:0))/cols);
   visible.forEach((m,i)=>{const n=Math.min(cols,visible.length+(group.length>capacity?1:0)-Math.floor(i/cols)*cols),x=cx+(i%cols-(n-1)/2)*radius*2.25,y=cy+(Math.floor(i/cols)-(nRows-1)/2)*radius*2.25;ball(ctx,x,y,radius,OUTCOMES[m.outcome]?.color||OUTCOMES.unknown.color);hits.push({x,y,radius:radius+2,marker:m,line:c,length:r,cell:data.cells[r][c]});});
   if(group.length>capacity){const i=visible.length,n=Math.min(cols,visible.length+1-Math.floor(i/cols)*cols);label(ctx,"+"+(group.length-visible.length),cx+(i%cols-(n-1)/2)*radius*2.25,cy+(Math.floor(i/cols)-(nRows-1)/2)*radius*2.25,Math.max(7,radius*1.5),"#fff","center",800);}
  }
  for(const m of data.markers||[]){if(!m.position)continue;const [x,y]=projectPitch(m.position.x,m.position.y);ball(ctx,x,y,4.8,OUTCOMES[m.outcome]?.color||OUTCOMES.unknown.color);hits.push({x,y,radius:8,marker:m,line:m.line,length:m.length,cell:data.cells[m.length]?.[m.line]});}
 }
 stumps(ctx,-.025);
 label(ctx,"OFF",215,44,12,"#e4e9d3","center",700);label(ctx,"STUMPS",400,44,12,"#e4e9d3","center",700);label(ctx,"LEG",585,44,12,"#e4e9d3","center",700);
 label(ctx,"STRIKER'S END",400,74,11,"#e8ebd6","center",600);label(ctx,"BOWLER'S END",400,529,11,"#e8ebd6","center",600);
 return hits;
}
