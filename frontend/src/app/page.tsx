"use client";

import React from "react";
import Link from "next/link";
import { GraduationCap, Sparkles, AudioLines, FileText, CheckCircle2, ChevronRight } from "lucide-react";
import Navbar from "../components/Navbar";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-main text-text-main flex flex-col relative overflow-hidden">
      {/* Background Decorative Glowing Orbs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-indigo/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-violet/15 rounded-full blur-[120px] pointer-events-none" />

      <Navbar />

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center max-w-5xl mx-auto z-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary-indigo/35 bg-primary-indigo/5 px-4 py-1.5 text-xs font-semibold text-primary-indigo mb-6 animate-pulse">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Next-Generation Lecture Analysis Tool</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-tight max-w-4xl mb-6">
          Turn Raw Lecture Audio Into <span className="bg-gradient-to-r from-primary-indigo to-primary-violet bg-clip-text text-transparent">Premium Study Materials</span>
        </h1>

        <p className="text-sm sm:text-base text-text-muted max-w-2xl leading-relaxed mb-10">
          Upload recordings, and automatically transcribe audio, detect course syllabus structure, and generate high-fidelity detailed notes, flashcards, and exam preparation Q&As in minutes.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Link
            href="/register"
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-indigo to-primary-violet hover:from-indigo-600 hover:to-violet-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary-indigo/25 hover:scale-[1.02] transition-all cursor-pointer"
          >
            <span>Get Started for Free</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto flex items-center justify-center rounded-xl border border-border-subtle bg-bg-card/50 hover:bg-slate-900 px-8 py-3.5 text-sm font-semibold text-text-main transition-all cursor-pointer"
          >
            Sign In
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
          {/* Card 1 */}
          <div className="rounded-2xl border border-border-subtle bg-bg-card/30 p-6 backdrop-blur-sm hover-lift">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-indigo/10 text-primary-indigo mb-4">
              <AudioLines className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-text-main mb-2">
              Advanced Speech-to-Text
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Whisper transcriber automatically converts lecture audio. Timestamps and diarization segments are mapped out to align with topics.
            </p>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-border-subtle bg-bg-card/30 p-6 backdrop-blur-sm hover-lift">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-violet/10 text-primary-violet mb-4">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-text-main mb-2">
              Smart Syllabus Detection
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Gemini AI models partition lecture flows into modules, detecting core concepts, equations, code examples, and theoretical definitions.
            </p>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-border-subtle bg-bg-card/30 p-6 backdrop-blur-sm hover-lift">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 mb-4">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-text-main mb-2">
              Study Guides & Flashcards
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Not just brief summaries. Generate detailed notes, interactive flashcards, exam questions with solutions, and printable PDF documents.
            </p>
          </div>
        </div>

        {/* Academic Quality Endorsement banner */}
        <div className="mt-20 border-t border-border-subtle/50 pt-10 w-full flex flex-col md:flex-row items-center justify-between gap-6 text-text-muted">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-semibold">100% Academic Integrity Preserved</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-semibold">No Generic AI Summaries</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-semibold">Ready for Long Audio (1–3 Hours)</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-bg-main py-6 px-6 text-center text-xs text-text-muted z-10">
        <p>© {new Date().getFullYear()} AI Lecture Notes Generator. Built for students seeking academic excellence.</p>
      </footer>
    </div>
  );
}
