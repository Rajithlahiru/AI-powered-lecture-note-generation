"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, LogOut, Search, User as UserIcon } from "lucide-react";
import { useAppStore } from "../store/store";

export default function Navbar() {
  const { user, logoutUser } = useAppStore();
  const router = useRouter();

  const handleLogout = () => {
    logoutUser();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-subtle bg-bg-main/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2.5 transition-opacity hover:opacity-90">
          <div className="flex h-10 w-10 items-center justify-between rounded-xl bg-gradient-to-tr from-primary-indigo to-primary-violet p-2 shadow-lg shadow-primary-indigo/25">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            AI Lecture Notes
          </span>
        </Link>

        {/* Navigation Elements */}
        <div className="flex items-center gap-6">
          {/* Search Shortcut */}
          <Link
            href="/search"
            className="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-card/50 px-3 py-1.5 text-sm text-text-muted transition-colors hover:border-slate-700 hover:text-white"
          >
            <Search className="h-4 w-4" />
            <span>Search notes...</span>
            <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-border-subtle bg-bg-main px-1.5 font-mono text-[10px] font-medium text-text-muted">
              ⌘K
            </kbd>
          </Link>

          {/* User Account / Actions */}
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2 rounded-full bg-bg-card border border-border-subtle px-3.5 py-1 text-sm text-text-main font-medium">
                <UserIcon className="h-3.5 w-3.5 text-primary-indigo" />
                <span>{user.email}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-transparent bg-transparent hover:bg-slate-900 px-3 py-1.5 text-sm font-medium text-text-muted hover:text-white transition-all cursor-pointer"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-primary-indigo px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-indigo-600 shadow-md shadow-primary-indigo/20 cursor-pointer"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
