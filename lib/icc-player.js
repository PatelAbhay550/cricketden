import {cache} from "react";
export const getICCPlayer=cache(async id=>{
 if(!/^\d{1,12}$/.test(String(id)))return null;
 const params=new URLSearchParams({client_id:"tPZJbRgIub3Vua93/DWtyQ==",feed_format:"json",lang:"en",player_id:String(id)});
 for(const version of ["v2","v1"]){
  try{
   const response=await fetch(`https://assets-icc.sportz.io/cricket/${version}/player?${params}`,{signal:AbortSignal.timeout(10000),next:{revalidate:3600}});
   if(!response.ok)continue;
   const profile=(await response.json())?.data?.profile;
   if(profile?.fullname||profile?.name)return {...profile,player_id:String(profile.player_id||id)};
  }catch(e){console.warn("ICC player profile unavailable:",e.message);}
 }
 return null;
});
