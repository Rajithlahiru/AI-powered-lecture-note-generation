"use client";

import React, { useState, useRef } from "react";
import { Upload, FileAudio, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { api, Lecture } from "../lib/api";
import { useAppStore } from "../store/store";

interface UploadZoneProps {
  onUploadSuccess?: (lecture: Lecture) => void;
}

export default function UploadZone({ onUploadSuccess }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const addLectureToList = useAppStore((state) => state.addLectureToList);

  const allowedExtensions = ["mp3", "wav", "m4a", "mp4"];

  const validateFile = (selectedFile: File): boolean => {
    const ext = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!ext || !allowedExtensions.includes(ext)) {
      setError(`Invalid file type. Please upload: ${allowedExtensions.join(", ")}`);
      return false;
    }
    // Limit to 250MB
    if (selectedFile.size > 250 * 1024 * 1024) {
      setError("File is too large. Maximum size allowed is 250MB.");
      return false;
    }
    setError(null);
    return true;
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        setFile(droppedFile);
        // Pre-fill title with filename without extension
        if (!title) {
          setTitle(droppedFile.name.split(".").slice(0, -1).join(" "));
        }
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
        if (!title) {
          setTitle(selectedFile.name.split(".").slice(0, -1).join(" "));
        }
      }
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      const lecture = await api.uploadLecture(title, file, (percent) => {
        setProgress(percent);
      });
      
      addLectureToList(lecture);
      setSuccess(true);
      setFile(null);
      setTitle("");
      if (onUploadSuccess) {
        onUploadSuccess(lecture);
      }
      // Reset success message after 4s
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to upload recording. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-bg-card/45 p-6 shadow-xl backdrop-blur-md">
      <h3 className="text-lg font-bold text-text-main mb-1.5 flex items-center gap-2">
        <Upload className="h-5 w-5 text-primary-indigo" />
        <span>Upload Lecture Recording</span>
      </h3>
      <p className="text-xs text-text-muted mb-5 leading-relaxed">
        Supports audio and video recordings (MP3, WAV, M4A, MP4) up to 250MB. Large lectures (1-3 hours) are fully supported.
      </p>

      <form onSubmit={handleUpload} className="space-y-4">
        {/* Title Input */}
        <div>
          <label htmlFor="lecture-title" className="block text-xs font-semibold text-text-muted mb-1.5">
            Lecture Title
          </label>
          <input
            id="lecture-title"
            type="text"
            required
            disabled={uploading}
            placeholder="e.g. CS101: Introduction to Data Structures - Lecture 3"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-border-subtle bg-bg-main/50 px-4 py-2.5 text-sm text-text-main placeholder-slate-600 focus:border-primary-indigo focus:outline-none transition-colors"
          />
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={file ? undefined : triggerFileSelect}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-all ${
            file ? "border-primary-indigo/40 bg-primary-indigo/5" : "border-border-subtle hover:border-slate-700 bg-bg-main/30"
          } ${dragActive ? "border-primary-indigo bg-primary-indigo/5 scale-[0.99]" : ""} ${
            uploading ? "pointer-events-none opacity-60" : "cursor-pointer"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.mp4"
            onChange={handleFileChange}
            className="hidden"
          />

          {file ? (
            <div className="flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-indigo/15 text-primary-indigo mb-3">
                <FileAudio className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-text-main max-w-xs truncate mb-1">
                {file.name}
              </p>
              <p className="text-xs text-text-muted mb-3">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                }}
                className="text-xs font-semibold text-rose-400 hover:text-rose-500 transition-colors bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1 rounded-lg"
              >
                Remove File
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-text-muted mb-3 transition-colors group-hover:bg-slate-750">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-text-main mb-1">
                Drag & drop your recording here, or <span className="text-primary-indigo">browse</span>
              </p>
              <p className="text-xs text-text-muted">
                Accepts MP3, WAV, M4A, MP4 (max 250MB)
              </p>
            </div>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-950/20 border border-rose-500/25 p-3.5 text-xs text-rose-300">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-400" />
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        {/* Success banner */}
        {success && (
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/25 p-3.5 text-xs text-emerald-300">
            <CheckCircle className="h-4.5 w-4.5 shrink-0 text-emerald-400" />
            <p className="leading-relaxed">Lecture uploaded successfully! Transcription and note generation have been queued.</p>
          </div>
        )}

        {/* Upload Progress */}
        {uploading && (
          <div className="space-y-2 bg-slate-950/40 p-4 border border-border-subtle rounded-xl">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-2 text-text-main">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary-indigo" />
                Sending file to server...
              </span>
              <span className="text-primary-indigo font-semibold">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary-indigo to-primary-violet transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit Action */}
        <button
          type="submit"
          disabled={!file || !title.trim() || uploading}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-indigo to-primary-violet hover:from-indigo-600 hover:to-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-indigo/15 hover:shadow-primary-indigo/25 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Uploading Lecture...</span>
            </>
          ) : (
            <span>Start AI Notes Generation</span>
          )}
        </button>
      </form>
    </div>
  );
}
