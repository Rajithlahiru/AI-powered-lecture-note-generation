"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ChevronRight, FileText, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";

import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { useAppStore } from "../../store/store";
import { api } from "../../lib/api";

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("query") || "";
  
  const [query, setQuery] = useState(initialQuery);
  const { 
    searchResults, loading, error, executeSearch, checkAuth 
  } = useAppStore();

  useEffect(() => {
    const initPage = async () => {
      await checkAuth();
      if (!api.isAuthenticated()) {
        router.push("/login");
        return;
      }
      
      if (initialQuery) {
        executeSearch(initialQuery);
      }
    };
    initPage();
  }, [initialQuery, checkAuth, router, executeSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    // Update URL param
    const params = new URLSearchParams();
    params.set("query", query);
    router.replace(`/search?${params.toString()}`);
    executeSearch(query);
  };

  const getMatchTypeLabel = (type: string) => {
    switch (type) {
      case "title":
        return <span className="bg-blue-500/10 text-blue-400 border border-blue-500/25 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Title Match</span>;
      case "transcript":
        return <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Transcript Match</span>;
      case "notes":
        return <span className="bg-violet-500/10 text-violet-400 border border-violet-500/25 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Study Notes Match</span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
      <Navbar />

      <div className="flex flex-1 max-w-7xl mx-auto w-full px-6">
        <Sidebar className="hidden md:flex" />

        {/* Search Results Area */}
        <main className="flex-1 py-8 md:pl-8 space-y-8">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white mb-1.5 flex items-center gap-2">
              <Search className="h-6 w-6 text-primary-indigo" />
              <span>Global Search</span>
            </h2>
            <p className="text-xs text-text-muted">
              Search key terms, topics, formulas, or concepts across all uploaded lectures.
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex gap-3 bg-bg-card/30 border border-border-subtle p-3 rounded-2xl">
            <input
              type="text"
              placeholder="Type search query (e.g. Relational algebra, Perceptron, Conway's Law)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent pl-3 pr-4 py-2 text-sm text-text-main placeholder-slate-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-primary-indigo hover:bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-primary-indigo/25 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <span>Search</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Results Listings */}
          <div className="space-y-4">
            {loading && searchResults.length === 0 ? (
              <div className="flex flex-col items-center py-20 gap-3">
                <Loader2 className="h-7 w-7 animate-spin text-primary-indigo" />
                <span className="text-xs text-text-muted">Searching all files in database...</span>
              </div>
            ) : error ? (
              <div className="text-center py-10 bg-rose-950/15 border border-rose-500/25 rounded-2xl text-xs text-rose-300">
                Search encounterd an error: {error}
              </div>
            ) : searchResults.length === 0 && initialQuery ? (
              <div className="text-center rounded-2xl border border-border-subtle bg-bg-card/10 py-16 px-4">
                <Search className="mx-auto h-10 w-10 text-slate-800 mb-3" />
                <h4 className="text-sm font-bold text-text-main mb-1">No Results Match</h4>
                <p className="text-xs text-text-muted leading-relaxed max-w-xs mx-auto">
                  We couldn&apos;t find any records matching &quot;{initialQuery}&quot;. Try adjusting your keywords.
                </p>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="space-y-4">
                <p className="text-xs text-text-muted">
                  Found {searchResults.length} results matching &quot;{initialQuery}&quot;
                </p>

                <div className="space-y-3">
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-border-subtle bg-bg-card/25 p-5 shadow-sm transition-all hover:bg-bg-card/35 hover-lift"
                    >
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary-indigo" />
                          <span className="text-xs font-bold text-text-main">
                            {result.lecture_title}
                          </span>
                        </div>
                        {getMatchTypeLabel(result.match_type)}
                      </div>

                      {result.topic_title && (
                        <p className="text-xs font-semibold text-primary-violet mb-2">
                          Section: {result.topic_title}
                        </p>
                      )}

                      <p className="text-xs text-text-muted italic bg-slate-950/20 border border-border-subtle p-3 rounded-lg leading-relaxed mb-4">
                        &quot;{result.matched_text}&quot;
                      </p>

                      <Link
                        href={`/notes/${result.lecture_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary-indigo hover:text-indigo-400"
                      >
                        <span>Open Lecture Notes</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-20 bg-bg-card/5 border border-dashed border-border-subtle rounded-2xl text-text-muted">
                Enter keywords in the bar above to start searching.
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary-indigo" />
        </div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
