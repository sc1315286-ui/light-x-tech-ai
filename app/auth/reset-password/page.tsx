"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LockKeyhole,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle
} from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function verifyRecovery() {
      try {
        const supabase = createClient();
        const code = new URLSearchParams(
          window.location.search
        ).get("code");

        if (code) {
          const { error } =
            await supabase.auth.exchangeCodeForSession(code);

          if (error) throw error;
        }

        const { data, error } =
          await supabase.auth.getSession();

        if (error || !data.session) {
          setError("Reset link is invalid or expired. Request a new link.");
          return;
        }

        setVerified(true);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify reset link."
        );
      } finally {
        setLoading(false);
      }
    }

    verifyRecovery();
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) throw error;

      setSuccess("Password updated successfully!");

      await supabase.auth.signOut();

      setTimeout(() => {
        router.replace("/login");
      }, 2000);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Password update failed."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#050816] px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-blue-500/20 bg-[#0b1124] p-7 shadow-2xl shadow-blue-950/30">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/30 bg-blue-500/10">
            <LockKeyhole size={30} className="text-blue-400" />
          </div>

          <h1 className="text-2xl font-bold tracking-wider">
            LIGHT X TECH
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Create Your New Password
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-blue-400" size={30} />
          </div>
        ) : verified ? (
          <form onSubmit={handleReset} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                New Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080d1b] px-4">
                <LockKeyhole size={18} className="text-blue-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full bg-transparent py-4 text-sm outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Confirm Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080d1b] px-4">
                <LockKeyhole size={18} className="text-blue-400" />

                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-transparent py-4 text-sm outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 font-semibold hover:bg-blue-500 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Updating...
                </>
              ) : (
                "UPDATE PASSWORD"
              )}
            </button>

          </form>
        ) : null}

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-300">
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-gray-500">
          LIGHT X TECH • SECURE PASSWORD RECOVERY
        </p>

      </div>
    </main>
  );
}
