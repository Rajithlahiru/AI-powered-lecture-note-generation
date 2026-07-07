"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Mail, Lock, AlertCircle, Loader2 } from "lucide-react";
import { useAppStore } from "../../store/store";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { registerUser, isAuthenticated, loading, error } = useAppStore();
  const [localError, setLocalError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!email || !password || !confirmPassword) {
      setLocalError("Please fill out all fields.");
      return;
    }

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    try {
      await registerUser(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      // Error handled by store
    }
  };

  return (
    <div className="min-h-screen bg-bg-main text-text-main flex flex-col items-center justify-center p-6 relative">
      {/* Background Orbs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-primary-violet/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Logo Header */}
      <Link href="/" className="flex items-center gap-2 mb-8 select-none transition-opacity hover:opacity-90">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-primary-indigo to-primary-violet p-1.5 shadow-md">
          <GraduationCap className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight text-white">
          AI Lecture Notes
        </span>
      </Link>

      {/* Register Card */}
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-bg-card/45 p-8 shadow-xl backdrop-blur-md">
        <h2 className="text-2xl font-extrabold tracking-tight text-white mb-1.5 text-center">
          Create Account
        </h2>
        <p className="text-xs text-text-muted text-center mb-6 leading-relaxed">
          Start generating rich academic summaries and flashcards.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email input */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                disabled={loading}
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-main/50 pl-10 pr-4 py-3 text-sm text-text-main placeholder-slate-650 focus:border-primary-indigo focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Password input */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                disabled={loading}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-main/50 pl-10 pr-4 py-3 text-sm text-text-main placeholder-slate-650 focus:border-primary-indigo focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Confirm Password input */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                disabled={loading}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-main/50 pl-10 pr-4 py-3 text-sm text-text-main placeholder-slate-650 focus:border-primary-indigo focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Error alerts */}
          {(error || localError) && (
            <div className="flex items-start gap-2.5 rounded-xl bg-rose-950/20 border border-rose-500/25 p-3.5 text-xs text-rose-300">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-400" />
              <p className="leading-relaxed">{localError || error}</p>
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-indigo to-primary-violet hover:from-indigo-600 hover:to-violet-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary-indigo/15 hover:shadow-primary-indigo/25 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Registering...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Footer linkages */}
        <div className="mt-6 text-center text-xs text-text-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-primary-indigo font-semibold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
