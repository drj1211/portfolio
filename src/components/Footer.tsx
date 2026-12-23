"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteData } from "@/lib/data";

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <footer className="relative z-10 border-t border-line">
      <div className="wrap py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
        <Link href="/" className="font-medium text-ink">{siteData.name}</Link>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={`mailto:${siteData.email}`} className="text-soft hover:text-warm">{siteData.email}</a>
          <Link href="/#contact" className="text-soft hover:text-warm">Contact</Link>
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
