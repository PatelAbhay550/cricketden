import Link from "next/link";
export const metadata={title:"Cricket players | CricketDen",robots:{index:false,follow:true},alternates:{canonical:"/players"}};
export default function PlayersPage(){
 return <main className="max-w-5xl mx-auto p-6"><h1 className="text-2xl font-bold">Cricket players</h1><p className="my-3 text-sm text-neutral-500">Browse available player performances in recent scorecards and rankings.</p><div className="flex gap-4 text-primary dark:text-rose-300 text-sm"><Link href="/stats">Statistics explorer</Link><Link href="/rankings">Player rankings</Link></div></main>;
}
