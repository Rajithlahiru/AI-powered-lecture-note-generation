"use client";

import React, { useState, useEffect } from "react";
import { Download, Copy, Check, Eye, EyeOff, FileText, ChevronRight } from "lucide-react";
import { Topic, api } from "../lib/api";

interface NotesViewerProps {
  lectureId: number;
  topics: Topic[];
  fullNotesContent: string;
}

export default function NotesViewer({ lectureId, topics, fullNotesContent }: NotesViewerProps) {
  const [collapsedTopics, setCollapsedTopics] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [activeTopicId, setActiveTopicId] = useState<number | null>(null);

  useEffect(() => {
    if (topics.length > 0 && activeTopicId === null) {
      setActiveTopicId(topics[0].id);
    }
  }, [topics, activeTopicId]);

  const toggleTopic = (id: number) => {
    setCollapsedTopics((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullNotesContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy notes", e);
    }
  };

  const handleScrollToTopic = (id: number) => {
    setActiveTopicId(id);
    const element = document.getElementById(`topic-${id}`);
    if (element) {
      // Smooth scroll below sticky header
      const yOffset = -80;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  // Simple, robust client-side markdown parser to render high quality HTML contents
  const parseMarkdown = (md: string) => {
    let html = md;

    // 1. Escape basic HTML entities to prevent injection
    html = html
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // 2. Parse Code Blocks
    html = html.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang, code) => `<pre><code class="language-${lang}">${code.trim()}</code></pre>`
    );

    // 3. Parse Inline Code
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // 4. Parse LaTeX equations (math blocks)
    html = html.replace(/\$\$([\s\S]*?)\$\$/g, '<div class="math-block">$$$1$$</div>');
    html = html.replace(/\$([^\$\n]+)\$/g, '<span class="text-indigo-400 font-serif">$1</span>');

    // 5. Parse Headings (H3 down to H4)
    html = html.replace(/^#### (.*?)$/gm, "<h4>$1</h4>");
    html = html.replace(/^### (.*?)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.*?)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.*?)$/gm, "<h1>$1</h1>");

    // 6. Parse Warning / Info Boxes
    html = html.replace(
      /^&gt;\s*\[!(WARNING|IMPORTANT|NOTE|TIP)\]\s*\n([\s\S]*?)(?=\n\n|\n$|$)/gm,
      (_, type, content) => {
        const colors: Record<string, string> = {
          WARNING: "border-rose-500 bg-rose-950/10 text-rose-200",
          IMPORTANT: "border-indigo-500 bg-indigo-950/10 text-indigo-200",
          NOTE: "border-blue-500 bg-blue-950/10 text-blue-200",
          TIP: "border-emerald-500 bg-emerald-950/10 text-emerald-200"
        };
        return `<div class="border-l-4 rounded-r-lg p-4 my-4 ${colors[type] || colors.NOTE}"><strong>${type}</strong>: ${content.trim().replace(/^&gt;\s?/gm, "")}</div>`;
      }
    );

    // 7. Parse standard Blockquotes
    html = html.replace(/^&gt;\s?(.*?)$/gm, "<blockquote>$1</blockquote>");

    // 8. Parse Bold and Italics
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    // 9. Parse Tables
    // Match Markdown table grids
    const tableRegex = /\|(.+)\|[\n\r]\|[ :-|]+\|[\n\r]((?:\|.+\|[\n\r]*)+)/g;
    html = html.replace(tableRegex, (match, headerRow, bodyRows) => {
      const headers = headerRow.split("|").map((h: string) => h.trim()).filter(Boolean);
      const rows = bodyRows
        .trim()
        .split("\n")
        .map((row: string) =>
          row
            .split("|")
            .map((r) => r.trim())
            .filter((_, i) => i > 0 && i <= headers.length)
        );

      const ths = headers.map((h: string) => `<th>${h}</th>`).join("");
      const trs = rows
        .map((row: string[]) => `<tr>${row.map((val) => `<td>${val}</td>`).join("")}</tr>`)
        .join("");

      return `<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
    });

    // 10. Parse Bullet Lists
    html = html.replace(/^\s*[\*\-]\s+(.*?)$/gm, "<li>$1</li>");
    // Simple wrapper for adjacent list items
    html = html.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
    html = html.replace(/<\/ul>\s*<ul>/g, "");

    // 11. Parse Paragraph breaks (consecutive double newlines)
    html = html.replace(/\n\n(?!<h|<pre|<table|<div|<ul|<block)(.*?)(?=\n\n|$)/g, "\n\n<p>$2</p>");

    return html;
  };

  return (
    <div className="flex gap-8 relative items-start">
      {/* Sticky Table of Contents Outline (Left Sidebar) */}
      <nav className="hidden lg:block w-72 shrink-0 sticky top-24 self-start max-h-[calc(100vh-8rem)] overflow-y-auto bg-bg-card/30 border border-border-subtle rounded-2xl p-5 backdrop-blur-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-4 px-1">
          Lecture Outline
        </h4>
        <div className="space-y-1.5">
          {topics.map((topic) => {
            const isActive = activeTopicId === topic.id;
            const isCollapsed = !!collapsedTopics[topic.id];
            
            return (
              <div key={topic.id} className="group">
                <button
                  onClick={() => handleScrollToTopic(topic.id)}
                  className={`w-full flex items-center justify-between text-left rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? "bg-primary-indigo/10 text-primary-indigo font-semibold border-l-2 border-primary-indigo"
                      : "text-text-muted hover:bg-bg-card hover:text-text-main"
                  }`}
                >
                  <span className="truncate pr-2">{topic.title}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Expand/Collapse preview click toggle */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTopic(topic.id);
                      }}
                      className="text-text-muted hover:text-white p-0.5 rounded transition-colors"
                      title={isCollapsed ? "Expand section" : "Collapse section"}
                    >
                      {isCollapsed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </button>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Quick actions box inside Outline */}
        <div className="mt-6 pt-5 border-t border-border-subtle flex flex-col gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-card/50 hover:bg-slate-900 py-2 text-xs font-semibold text-text-main transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-text-muted" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
          
          <a
            href={api.getExportUrl(lectureId, "markdown")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-card/50 hover:bg-slate-900 py-2 text-xs font-semibold text-text-main transition-all text-center cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-text-muted" />
            <span>Download .MD</span>
          </a>

          <a
            href={api.getExportUrl(lectureId, "pdf")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-primary-indigo hover:bg-indigo-600 py-2 text-xs font-semibold text-white shadow-md shadow-primary-indigo/25 transition-all text-center cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Print / Save PDF</span>
          </a>
        </div>
      </nav>

      {/* Main Content Pane */}
      <div className="flex-1 space-y-8 max-w-3xl">
        {/* Mobile quick action bar */}
        <div className="flex lg:hidden gap-3 items-center justify-end border-b border-border-subtle pb-4">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-card/50 px-3 py-1.5 text-xs font-semibold text-text-main cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Copy</span>
          </button>
          <a
            href={api.getExportUrl(lectureId, "markdown")}
            className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-card/50 px-3 py-1.5 text-xs font-semibold text-text-main cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>.MD</span>
          </a>
          <a
            href={api.getExportUrl(lectureId, "pdf")}
            target="_blank"
            className="flex items-center gap-1.5 rounded-lg bg-primary-indigo px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF</span>
          </a>
        </div>

        {topics.map((topic) => {
          const isCollapsed = !!collapsedTopics[topic.id];
          return (
            <section
              key={topic.id}
              id={`topic-${topic.id}`}
              className={`rounded-2xl border border-border-subtle bg-bg-card/25 shadow-md overflow-hidden transition-all duration-300 ${
                isCollapsed ? "opacity-60" : "opacity-100"
              }`}
            >
              {/* Header block */}
              <div
                onClick={() => toggleTopic(topic.id)}
                className="flex items-center justify-between border-b border-border-subtle bg-bg-main/30 px-6 py-4.5 cursor-pointer hover:bg-bg-main/55 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-violet/10 text-primary-violet text-xs font-semibold">
                    #
                  </div>
                  <h3 className="text-sm font-bold text-text-main tracking-tight">
                    {topic.title}
                  </h3>
                </div>
                
                <div className="flex items-center gap-4 text-xs text-text-muted">
                  {topic.start_time !== null && (
                    <span className="font-mono bg-slate-900 border border-border-subtle px-2 py-0.5 rounded">
                      {Math.floor(topic.start_time / 60)}m {Math.floor(topic.start_time % 60)}s
                    </span>
                  )}
                  <ChevronRight
                    className={`h-4 w-4 transition-transform duration-250 ${
                      isCollapsed ? "" : "rotate-90 text-primary-indigo"
                    }`}
                  />
                </div>
              </div>

              {/* Notes Content Block */}
              {!isCollapsed && (
                <div className="p-6 md:p-8 markdown-body">
                  <div
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(topic.content) }}
                  />
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
