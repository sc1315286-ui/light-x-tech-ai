"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LockKeyhole,
  Mail,
  Loader2,
  Eye,
  EyeOff,
  KeyRound
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        setError(error.message);
        return;
      }

      router.replace("/");
      router.refresh();

    } catch (err) {
      console.error("Login Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your registered email address first.");
      return;
    }

    setResetLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo:
            `${window.location.origin}/auth/reset-password`
        }
      );

      if (error) {
        console.error("Supabase Reset Error:", error);
        setError(error.message);
        return;
      }

      setSuccess(
        "If this email is registered, a password reset link will be sent. Please check your inbox and spam folder."
      );

    } catch (err) {
      console.error("Password Reset Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : JSON.stringify(err)
      );

    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#050816] px-5 text-white">

      <div className="w-full max-w-md rounded-3xl border border-blue-500/20 bg-[#0b1124] p-7 shadow-2xl shadow-blue-950/30">

        {/* HEADER */}

        <div className="mb-8 text-center">

          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/30 bg-blue-500/10">

            <LockKeyhole
              size={30}
              className="text-blue-400"
            />

          </div>

          <h1 className="text-2xl font-bold tracking-wider">
            LIGHT X TECH
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            AUTOPILOT AI — Secure Login
          </p>

        </div>

        {/* LOGIN FORM */}

        <form
          onSubmit={handleLogin}
          className="space-y-5"
        >

          {/* EMAIL */}

          <div>

            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080d1b] px-4">

              <Mail
                size={18}
                className="text-blue-400"
              />

              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-transparent py-4 text-sm outline-none"
              />

            </div>

          </div>

          {/* PASSWORD */}

          <div>

            <div className="mb-2 flex items-center justify-between">

              <label className="block text-sm text-gray-300">
                Password
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetLoading}
                className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50"
              >

                {resetLoading
                  ? "Sending..."
                  : "Forgot Password?"}

              </button>

            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080d1b] px-4">

              <LockKeyhole
                size={18}
                className="text-blue-400"
              />

              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-transparent py-4 text-sm outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400"
                aria-label="Toggle password visibility"
              >

                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}

              </button>

            </div>

          </div>

          {/* ERROR */}

          {error && (

            <div className="break-words rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">

              {error}

            </div>

          )}

          {/* SUCCESS */}

          {success && (

            <div className="break-words rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-300">

              {success}

            </div>

          )}

          {/* LOGIN BUTTON */}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 font-semibold transition hover:bg-blue-500 disabled:opacity-60"
          >

            {loading ? (

              <>
                <Loader2
                  size={18}
                  className="animate-spin"
                />

                Signing In...
              </>

            ) : (

              "SIGN IN"

            )}

          </button>

        </form>

        {/* FOOTER */}

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">

          <KeyRound size={14} />

          Protected Access • LIGHT X TECH AUTOPILOT

        </div>

      </div>

    </main>
  );
}
