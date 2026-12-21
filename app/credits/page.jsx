import Link from "next/link";
export const metadata={title:"Statistics credits | CricketDen",alternates:{canonical:"/credits"}};
export default function Credits(){
 return <main className="max-w-3xl mx-auto px-4 py-8 min-h-[50vh] space-y-3"><h1 className="text-2xl font-bold">Statistics credits</h1><p className="text-sm">Stats Lab contains information from <a href="https://cricsheet.org/" className="underline">Cricsheet</a>, which is made available under the <a href="https://opendatacommons.org/licenses/by/1-0/" className="underline">ODC Attribution License</a>.</p><Link className="text-sm underline" href="/stats/lab">Back to Stats Lab</Link></main>;
}
