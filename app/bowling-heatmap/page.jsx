import Link from "next/link";
import {BowlingHeatmapImport} from "@/components/BowlingHeatmap";
export const metadata={title:"Bowling Heatmap | CricketDen",description:"Build a categorical cricket bowling heatmap from authorized ball-by-ball JSON, with line and length filters."};
export default function Page(){return <main className="max-w-4xl mx-auto px-4 py-6 text-neutral-900 dark:text-neutral-100"><Link href="/" className="text-sm text-neutral-500 hover:underline">← All matches</Link><h1 className="text-2xl font-bold mt-4 mb-2">Bowling heatmap</h1><p className="text-sm text-neutral-500 mb-6">Explore line and length distributions from a match. No fabricated coordinates or full-match coverage claims.</p><BowlingHeatmapImport/></main>}
