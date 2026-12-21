import {searchPlayers} from "@/lib/stats-engine.mjs";
export async function GET(request){
 const q=new URL(request.url).searchParams.get("q")||"";
 return Response.json({players:searchPlayers(q.slice(0,80))},{headers:{"Cache-Control":"public, s-maxage=3600"}});
}
