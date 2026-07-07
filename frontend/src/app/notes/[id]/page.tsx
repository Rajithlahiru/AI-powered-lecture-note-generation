"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, GraduationCap, FileText, Sparkles, AudioLines, BookOpen, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";

import Navbar from "../../../components/Navbar";
import NotesViewer from "../../../components/NotesViewer";
import StudyMaterials from "../../../components/StudyMaterials";
import { useAppStore } from "../../../store/store";
import { api } from "../../../lib/api";

export default function NotesPage() {
  const { id } = useParams();
  const router = useRouter();
  const lectureId = Number(id);

  const { 
    activeLecture, loading, error, fetchLectureDetails, checkAuth 
  } = useAppStore();
  
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<"notes" | "study">("notes");

  useEffect(() => {
    const initPage = async () => {
      await checkAuth();
      if (!api.isAuthenticated()) {
        router.push("/login");
        return;
      }
      
      if (lectureId) {
        try {
          await fetchLectureDetails(lectureId);
        } catch (e) {
          // Handled by store
        }
      }
    };
    initPage();
  }, [lectureId, checkAuth, router, fetchLectureDetails]);

  // Loading skeleton screen
  if (loading || !activeLecture) {
    return (
      <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary-indigo" />
          <span className="text-sm font-semibold text-text-muted">Loading study guides...</span>
        </div>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
        <Navbar />
        <div className="flex-1 max-w-md mx-auto flex flex-col items-center justify-center text-center p-6">
          <AlertCircle className="h-12 w-12 text-rose-400 mb-4" />
          <h3 className="text-lg font-bold text-white mb-1.5">Failed to load Notes</h3>
          <p className="text-xs text-text-muted mb-6 leading-relaxed">{error}</p>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-primary-indigo hover:bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-main text-text-main flex flex-col">
      <Navbar />

      {/* Top Breadcrumb & Heading Bar */}
      <section className="border-b border-border-subtle bg-bg-card/20 py-4.5 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-white transition-colors mb-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Back to Library</span>
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-white">
              {activeLecture.title}
            </h1>
          </div>

          {/* Tab buttons to toggle notes/study aids */}
          <div className="flex bg-slate-950/40 p-1 border border-border-subtle rounded-xl max-w-fit">
            <button
              onClick={() => setActiveWorkspaceTab("notes")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                activeWorkspaceTab === "notes"
                  ? "bg-primary-indigo text-white shadow-md shadow-primary-indigo/20"
                  : "text-text-muted hover:text-white"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Lecture Notes</span>
            </button>
            <button
              onClick={() => setActiveWorkspaceTab("study")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                activeWorkspaceTab === "study"
                  ? "bg-primary-indigo text-white shadow-md shadow-primary-indigo/20"
                  : "text-text-muted hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Study Materials</span>
            </button>
          </div>
        </div>
      </section>

      {/* Workspace Area */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {activeWorkspaceTab === "notes" ? (
          activeLecture.generated_notes ? (
            <NotesViewer
              lectureId={activeLecture.id}
              topics={activeLecture.topics}
              fullNotesContent={activeLecture.generated_notes.content}
            />
          ) : (
            <div className="text-center py-20 bg-bg-card/10 border border-dashed border-border-subtle rounded-2xl">
              <AudioLines className="mx-auto h-12 w-12 text-slate-700 mb-3 animate-pulse" />
              <h4 className="text-sm font-bold text-text-main mb-1">Notes Under Generation</h4>
              <p className="text-xs text-text-muted max-w-xs mx-auto">
                AI is compiling detailed lecture guides for you. Please check back in a moment.
              </p>
            </div>
          )
        ) : activeLecture.summaries ? (
          <div className="max-w-4xl mx-auto">
            <StudyMaterials summary={activeLecture.summaries} />
          </div>
        ) : (
          <div className="text-center py-20 bg-bg-card/10 border border-dashed border-border-subtle rounded-2xl">
            <GraduationCap className="mx-auto h-12 w-12 text-slate-700 mb-3" />
            <h4 className="text-sm font-bold text-text-main mb-1">No Materials Found</h4>
            <p className="text-xs text-text-muted max-w-xs mx-auto">
              Syllabus synthesis will compile as soon as notes finish generating.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
