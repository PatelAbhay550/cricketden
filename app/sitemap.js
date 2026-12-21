import { presets } from "@/lib/stats-engine.mjs";
import { absoluteUrl } from "@/lib/site";
import { getFixtureDirectory } from "@/lib/cricket-feed";
export const revalidate = 300;
const paths = ["/","/stats","/stats/lab",...presets.map(p=>"/stats/lab/"+p.slug),"/records","/Blogs","/live-blogs","/champions-trophy-2025","/ipl2025/matches","/ipl2025/points-table","/ipl2025/squads","/ipl2025/stats","/ipl2024","/ipl2024/table","/ipl2024/stats","/sa20-2026","/sa20-2026/table","/rankings","/rankings/bowlers","/rankings/all-rounders","/rankings/teams","/quiz/test-matches/unique-records","/ContactUs","/privacy","/Terms"];
export default async function sitemap() {
  const {matches} = await getFixtureDirectory().catch(()=>({matches:[]}));
  const fixtures = matches.filter(m=>/^\/(match|fancode)\/\d+$/.test(m.href) && m.teams.length===2 && m.status!=="other");
  return [...new Set([...paths,...fixtures.map(m=>m.href)])].map(path=>({url:absoluteUrl(path)}));
}
