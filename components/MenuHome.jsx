import Link from "next/link";
const links = [["Matches","/"],["Statistics","/stats"],["Stats Lab","/stats/lab"],["Records","/records"],["Rankings","/rankings"],["News","/Blogs"],["Quiz","/quiz/test-matches/unique-records"],["Archives","/#archives"]];
export default function MenuHome(){
 return <nav aria-label="Main navigation" className="bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-700"><div className="max-w-6xl mx-auto flex gap-6 px-4 overflow-x-auto whitespace-nowrap">{links.map(([label,href])=><Link key={href} href={href} className="py-3 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:text-primary">{label}</Link>)}</div></nav>;
}
