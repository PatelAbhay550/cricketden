import { Inter } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MenuHome from "@/components/MenuHome";


const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CricketDen - Latest Cricket Score and Analysis",
  description:
    "Cricket live Score by Abhay Patel. Get latest cricket score, Cricket Schedule, Upcoming Cricket tour details",
   openGraph: { siteName: "CricketDen", type: "website" },
  twitter: { card: "summary" },
  alternates: {
    canonical: './', 
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
    <head>
    <meta name="msvalidate.01" content="64E05977C11ECE764FB156742F112CCC" />
    <meta name="google-site-verification" content="7-6j7haeyJWEhikD2wtLIv8Ei8tdX7VOIO3amkGNYdo" />
    
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8804622562841633" crossOrigin="anonymous"></script>
    </head>
      <body className={inter.className}>
        <Header />
    <MenuHome />
        {children}
        <Footer />
      </body>
    </html>
  );
}



