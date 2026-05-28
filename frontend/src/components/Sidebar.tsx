"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderHeart, LayoutDashboard, Search, Upload } from "lucide-react";
import clsx from "clsx";

interface SidebarProps {
  className?: string;
}

export default function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();

  const links = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Search Lectures", href: "/search", icon: Search },
  ];

  return (
    <aside
      className={clsx(
        "flex h-[calc(100vh-4rem)] w-64 flex-col border-r border-border-subtle bg-bg-main/50 px-4 py-6",
        className
      )}
    >
      <div className="space-y-1.5">
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Workspace
        </p>
        <div className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={clsx(
                  "flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 cursor-pointer",
                  isActive
                    ? "bg-primary-indigo/10 text-primary-indigo border-l-2 border-primary-indigo font-semibold"
                    : "text-text-muted hover:bg-bg-card hover:text-text-main"
                )}
              >
                <Icon className={clsx("h-4.5 w-4.5", isActive ? "text-primary-indigo" : "text-text-muted")} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-8 space-y-1.5">
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Study Tools
        </p>
        <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-4.5 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-primary-violet mb-2.5" />
          <h4 className="text-xs font-semibold text-text-main mb-1">Interactive Syllabus</h4>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Click into any lecture note to see the topic-wise breakdown, study cards and exam queries!
          </p>
        </div>
      </div>

      <div className="mt-auto">
        <div className="rounded-xl border border-border-subtle bg-gradient-to-br from-indigo-950/20 to-violet-950/20 p-4.5">
          <h4 className="text-xs font-bold text-text-main mb-1.5">Gemini 2.5 Powered</h4>
          <p className="text-[11px] text-text-muted leading-relaxed mb-3">
            Academic notes generated represent deep curriculum insights from raw recordings.
          </p>
          <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary-indigo to-primary-violet w-[85%] rounded-full" />
          </div>
        </div>
      </div>
    </aside>
  );
}
