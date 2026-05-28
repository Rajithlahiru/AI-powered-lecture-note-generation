"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  FileText, Clock, PlayCircle, AlertCircle, Trash2, 
  Search, Loader2, Sparkles, AudioLines, GraduationCap, CheckCircle2 
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import UploadZone from "../../components/UploadZone";
import { useAppStore } from "../../store/store";
import { api, Lecture } from "../../lib/api";

export default function DashboardPage() {
  const { 
    user, isAuthenticated, lectures, loading, fetchLectures, deleteLecture, checkAuth 
  } = useAppStore();
  
  const [filterQuery, setFilterQuery] = useState("");
  const [pollingActive, setPollingActive] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Session safety check
    const checkSession = async () => {
      await checkAuth();
      if (!api.isAuthenticated()) {
        router.push("/login");
      } else {
        fetchLectures();
      }
    };
    checkSession();
  }, [checkAuth, router, fetchLectures]);

  // Status Polling Effect:
  // If any lecture is not completed/failed, poll every 3.5s to update progress in dashboard
  useEffect(() => {
    const activeJobs = lectures.some(
      (l) => l.status === "PENDING" || l.status === "TRANSCRIBING" || l.status === "ANALYZING"
    );

    if (activeJobs && !pollingActive) {
      setPollingActive(true);
      const interval = setInterval(async () => {
        await fetchLectures();
      }, 3500);

      return () => {
        clearInterval(interval);
        setPollingActive(false);
      };
    }
  }, [lectures, pollingActive, fetchLectures]);

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this lecture? This deletes all notes and audio permanently.")) {
      try {
        await deleteLecture(id);
      } catch (err) {
        alert("Failed to delete lecture");
      }
    }
  };

  const formatDuration = (secs: number | null): string => {
    if (!secs) return "--:--";
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const formatDate = (dateStr: string): string => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };

  const filteredLectures = lectures.filter((l) =>
    l.title.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const getStatusComponent = (status: Lecture["status"]) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Queued
          </span>
        );
      case "TRANSCRIBING":
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-indigo-950/40 border border-primary-indigo/35 px-2 py-0.5 text-[10px] font-bold text-indigo-400">
            <AudioLines className="h-3 w-3 animate-pulse" />
            Transcribing
          </span>
        );
      case "ANALYZING":
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-violet-950/40 border border-primary-violet/35 px-2 py-0.5 text-[10px] font-bold text-violet-400">
            <GraduationCap className="h-3 w-3 animate-pulse" />
            AI Notes Flow
          </span>
        );
      case "COMPLETED":
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-950/40 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Completed
          </span>
        );
      case "FAILED":
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-rose-950/40 border border-rose-500/25 px-2 py-0.5 text-[10px] font-bold text-rose-400">
            <AlertCircle className="h-3 w-3" />
            Failed
          </span>
        );
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
      <Navbar />

      <div className="flex flex-1 max-w-7xl mx-auto w-full px-6">
        <Sidebar className="hidden md:flex" />

        {/* Main Work Area */}
        <main className="flex-1 py-8 md:pl-8 space-y-8">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white mb-1.5">
              Study Dashboard
            </h2>
            <p className="text-xs text-text-muted">
              Manage your audio library, review AI transcripts and study summaries.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left columns: Search & Lectures list */}
            <div className="lg:col-span-2 space-y-6">
              {/* Local Search and Title bar */}
              <div className="flex items-center gap-4 bg-bg-card/30 border border-border-subtle p-3 rounded-2xl">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Filter recordings in your library..."
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    className="w-full bg-transparent pl-10 pr-4 py-1.5 text-sm text-text-main placeholder-slate-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Lectures display */}
              {loading && lectures.length === 0 ? (
                /* Skeleton loader */
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-28 rounded-2xl border border-border-subtle bg-bg-card/25 animate-pulse" />
                  ))}
                </div>
              ) : filteredLectures.length === 0 ? (
                <div className="text-center rounded-2xl border border-border-subtle border-dashed bg-bg-card/10 py-16 px-4">
                  <FileText className="mx-auto h-12 w-12 text-slate-700 mb-3" />
                  <h4 className="text-sm font-bold text-text-main mb-1">No Lectures Found</h4>
                  <p className="text-xs text-text-muted leading-relaxed max-w-xs mx-auto">
                    {filterQuery ? "No recordings match your search filter." : "Get started by uploading your first lecture audio recording on the right panel."}
                  </p>
                </div>
              ) : (
                /* Lecture lists cards deck */
                <div className="space-y-4">
                  {filteredLectures.map((lecture) => {
                    const isProcessing = lecture.status !== "COMPLETED" && lecture.status !== "FAILED";
                    return (
                      <div
                        key={lecture.id}
                        className={`group relative rounded-2xl border border-border-subtle bg-bg-card/25 p-5 shadow-sm transition-all duration-200 ${
                          isProcessing 
                            ? "border-slate-800" 
                            : "hover-lift hover:border-slate-850 hover:bg-bg-card/35"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-3">
                              {/* Title */}
                              {lecture.status === "COMPLETED" ? (
                                <Link
                                  href={`/notes/${lecture.id}`}
                                  className="text-sm font-bold text-text-main hover:text-primary-indigo hover:underline transition-colors"
                                >
                                  {lecture.title}
                                </Link>
                              ) : (
                                <span className="text-sm font-bold text-slate-350">
                                  {lecture.title}
                                </span>
                              )}
                              {/* Status Badge */}
                              {getStatusComponent(lecture.status)}
                            </div>

                            {/* Details meta */}
                            <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {formatDuration(lecture.duration)}
                              </span>
                              <span className="h-1 w-1 bg-slate-750 rounded-full" />
                              <span>Uploaded: {formatDate(lecture.created_at)}</span>
                            </div>
                          </div>

                          {/* Action panel */}
                          <div className="flex items-center gap-2">
                            {lecture.status === "COMPLETED" && (
                              <Link
                                href={`/notes/${lecture.id}`}
                                className="flex items-center justify-center gap-1 rounded-lg bg-primary-indigo hover:bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-primary-indigo/20 transition-all"
                              >
                                <PlayCircle className="h-3.5 w-3.5" />
                                <span>Read Notes</span>
                              </Link>
                            )}
                            <button
                              onClick={(e) => handleDelete(e, lecture.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-card hover:bg-rose-950/20 hover:border-rose-500/30 text-text-muted hover:text-rose-400 transition-all cursor-pointer"
                              title="Delete Lecture"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Animated progress indicators for active jobs */}
                        {isProcessing && (
                          <div className="mt-4 space-y-1.5">
                            <div className="h-1 w-full bg-slate-900 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-primary-indigo to-primary-violet rounded-full w-[45%] animate-pulse" />
                            </div>
                            <span className="text-[10px] text-text-muted">
                              Processing in background... Don&apos;t close this page.
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right column: Drag & Drop upload widget */}
            <div>
              <UploadZone onUploadSuccess={() => fetchLectures()} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
