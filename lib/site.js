// One production origin. Set NEXT_PUBLIC_SITE_URL if the custom domain returns.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://cricketden.vercel.app").replace(/\/+$/, "");
export const absoluteUrl = (path = "/") => new URL(path, SITE_URL).toString();
