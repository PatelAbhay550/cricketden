import Link from "next/link";
import DarkLightSwitch from "./DarkLightSwitch";
export default function Header(){
 return <header className="bg-primary dark:bg-dark"><div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between"><Link href="/" className="text-2xl font-bold tracking-tight text-white" aria-label="CricketDen home">Cricket<span className="text-accent-light">den</span></Link><div className="flex items-center gap-3"><Link href="/bowling-heatmap" className="text-xs sm:text-sm font-medium text-white hover:underline">Heatmap</Link><DarkLightSwitch/></div></div></header>;
}
