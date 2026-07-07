"use client";

import React, { useState } from "react";
import { BookOpen, FileText, CheckSquare, Sparkles, ChevronRight, ChevronLeft, RefreshCw, ChevronDown } from "lucide-react";
import { Summary, ExamQuestion, Flashcard } from "../lib/api";

interface StudyMaterialsProps {
  summary: Summary;
}

export default function StudyMaterials({ summary }: StudyMaterialsProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "flashcards" | "exam">("summary");
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({});

  const toggleQuestion = (index: number) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleNextCard = () => {
    setCardFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev + 1) % summary.flashcards.length);
    }, 150);
  };

  const handlePrevCard = () => {
    setCardFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev - 1 + summary.flashcards.length) % summary.flashcards.length);
    }, 150);
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-bg-card/45 shadow-xl backdrop-blur-md overflow-hidden">
      {/* Tabs Header */}
      <div className="flex border-b border-border-subtle bg-bg-main/40">
        <button
          onClick={() => setActiveTab("summary")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            activeTab === "summary"
              ? "border-primary-indigo text-primary-indigo bg-primary-indigo/5"
              : "border-transparent text-text-muted hover:text-text-main hover:bg-slate-900/30"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Summary & Takeaways</span>
        </button>
        <button
          onClick={() => setActiveTab("flashcards")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            activeTab === "flashcards"
              ? "border-primary-indigo text-primary-indigo bg-primary-indigo/5"
              : "border-transparent text-text-muted hover:text-text-main hover:bg-slate-900/30"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Active Recall Flashcards</span>
        </button>
        <button
          onClick={() => setActiveTab("exam")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            activeTab === "exam"
              ? "border-primary-indigo text-primary-indigo bg-primary-indigo/5"
              : "border-transparent text-text-muted hover:text-text-main hover:bg-slate-900/30"
          }`}
        >
          <CheckSquare className="h-4 w-4" />
          <span>Exam Prep Q&A</span>
        </button>
      </div>

      {/* Tab Content Panel */}
      <div className="p-6">
        {/* --- SUMMARY TAB --- */}
        {activeTab === "summary" && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-primary-indigo mb-2.5">
                Lecture Synopsis
              </h4>
              <p className="text-sm text-text-muted leading-relaxed bg-slate-950/20 p-4 border border-border-subtle rounded-xl">
                {summary.brief_summary}
              </p>
            </div>
            
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-primary-violet mb-3">
                Key Takeaways
              </h4>
              <ul className="space-y-2.5">
                {summary.key_takeaways.map((takeaway, idx) => (
                  <li key={idx} className="flex gap-3 text-sm text-text-main">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-violet/10 text-xs font-semibold text-primary-violet">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{takeaway}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* --- FLASHCARDS TAB --- */}
        {activeTab === "flashcards" && summary.flashcards.length > 0 && (
          <div className="flex flex-col items-center py-4">
            <span className="text-xs font-semibold text-text-muted mb-4">
              Card {currentCardIndex + 1} of {summary.flashcards.length}
            </span>

            {/* Flashcard Frame */}
            <div
              onClick={() => setCardFlipped(!cardFlipped)}
              className="group relative h-48 w-full max-w-md cursor-pointer perspective-1000 mb-6"
            >
              <div
                className={`relative h-full w-full rounded-2xl border border-border-subtle transition-all duration-500 transform-style-3d p-6 flex flex-col items-center justify-center text-center shadow-lg ${
                  cardFlipped 
                    ? "bg-gradient-to-br from-primary-violet/10 to-violet-950/20 border-primary-violet/30 rotate-y-180" 
                    : "bg-slate-950/30 hover:bg-slate-950/50"
                }`}
              >
                {!cardFlipped ? (
                  /* Front side (Question) */
                  <div className="backface-hidden flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary-indigo mb-3 bg-primary-indigo/10 px-2.5 py-1 rounded-full">
                      Question
                    </span>
                    <p className="text-base font-semibold text-text-main leading-relaxed px-4">
                      {summary.flashcards[currentCardIndex].question}
                    </p>
                    <span className="absolute bottom-4 flex items-center gap-1 text-[10px] text-text-muted group-hover:text-text-main transition-colors">
                      <RefreshCw className="h-3 w-3 animate-spin-slow" />
                      Click card to reveal answer
                    </span>
                  </div>
                ) : (
                  /* Back side (Answer) */
                  <div className="rotate-y-180 backface-hidden flex flex-col items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary-violet mb-3 bg-primary-violet/15 px-2.5 py-1 rounded-full">
                      Answer
                    </span>
                    <p className="text-sm text-text-main leading-relaxed px-4 font-medium">
                      {summary.flashcards[currentCardIndex].answer}
                    </p>
                    <span className="absolute bottom-4 text-[10px] text-text-muted">
                      Click to flip back
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Flashcards controls */}
            <div className="flex items-center gap-4">
              <button
                onClick={handlePrevCard}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-card hover:bg-slate-900 text-text-muted hover:text-white transition-all cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setCardFlipped(!cardFlipped)}
                className="rounded-xl border border-border-subtle bg-bg-card/80 px-5 py-2 text-xs font-semibold text-text-main hover:bg-slate-900 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Flip
              </button>
              <button
                onClick={handleNextCard}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-card hover:bg-slate-900 text-text-muted hover:text-white transition-all cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* --- EXAM PREP TAB --- */}
        {activeTab === "exam" && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-primary-indigo mb-3.5">
              Practice Exam Questions
            </h4>
            
            {summary.exam_questions.map((item, idx) => {
              const isExpanded = !!expandedQuestions[idx];
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border-subtle bg-slate-950/20 overflow-hidden transition-colors hover:border-slate-800"
                >
                  <button
                    onClick={() => toggleQuestion(idx)}
                    className="w-full flex items-center justify-between p-4 text-left font-semibold text-sm text-text-main hover:bg-slate-900/40 transition-colors cursor-pointer"
                  >
                    <span className="pr-4 leading-relaxed">{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-text-muted shrink-0 transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="border-t border-border-subtle bg-bg-card/30 p-4 text-xs text-text-muted leading-relaxed">
                      <div className="font-bold text-primary-violet mb-2">Model Answer:</div>
                      <p className="whitespace-pre-line text-slate-300 font-medium bg-slate-950/30 p-3 rounded-lg border border-border-subtle">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style jsx global>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .transform-style-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
