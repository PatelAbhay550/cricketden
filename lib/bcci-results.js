export async function getBCCIResults(){
 try{
  const r=await fetch("https://stats.bcci.tv/match/results/?page=1&size=5",{headers:{accept:"application/json"},next:{revalidate:1800},signal:AbortSignal.timeout(7000)});
  if(!r.ok)return [];
  const d=await r.json();
  return (Array.isArray(d.match)?d.match:[]).filter(m=>m.match_status==="complete"&&m.name&&m.result_string).slice(0,5).map(m=>({id:m.match_id,name:m.name,result:m.result_string,date:m.start_date,venue:m.ground_name}));
 }catch{return []}
}
