import Link from "next/link";
import {db} from "@/firebase";
import {collection,getDocs,query,orderBy} from "firebase/firestore";
import MatchDirectory from "./MatchDirectory";
import {getFixtureDirectory} from "../lib/cricket-feed";

export async function getBlogs(){
 try{const snapshot=await getDocs(query(collection(db,"allblogs"),orderBy("timestamp","desc")));return snapshot.docs.map(doc=>({id:doc.id,...doc.data()}));}
 catch(error){console.warn("Blog list unavailable:",error.message);return [];}
}
export default async function HomePage(){
 const [directory,blogs]=await Promise.all([getFixtureDirectory(),getBlogs()]);
 return <div className="bg-neutral-50 dark:bg-neutral-950 min-h-screen"><main className="max-w-6xl mx-auto px-3 sm:px-5 pt-6 pb-10"><MatchDirectory matches={directory.matches} errors={directory.errors}/>
 {blogs.length>0&&<section><div className="flex justify-between items-center mb-4"><h2 className="text-lg font-semibold dark:text-white">Cricket news & blogs</h2><Link href="/Blogs" className="text-sm text-primary dark:text-rose-300">View all</Link></div><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{blogs.slice(0,6).map(blog=><Link key={blog.id} href={"/Blogs/"+blog.slug} className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 overflow-hidden">{blog.coverimage&&<img src={blog.coverimage} alt="" className="w-full h-36 object-cover"/>}<div className="p-4"><h3 className="font-semibold text-sm dark:text-white">{blog.title}</h3><p className="text-xs text-neutral-500 mt-2 line-clamp-2">{blog.desc||""}</p></div></Link>)}</div></section>}
 <div id="archives" className="mt-8 border-t border-neutral-200 dark:border-neutral-700 pt-4 flex flex-wrap gap-4 text-xs text-neutral-600 dark:text-neutral-400"><span className="font-semibold">Archives</span><Link href="/ipl2024">IPL 2024</Link><Link href="/ipl2025">IPL 2025</Link><Link href="/sa20-2026">SA20 2026</Link></div></main></div>;
}
