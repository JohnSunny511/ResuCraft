"use client";

import React, { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, ThemeToggle } from "@/components/ui";
import { FileText, Lock, Mail, Globe, Sparkles } from "lucide-react";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/");
    }
  }, [status, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Please enter your passcode.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setError(res.error);
      } else {
        router.push("/");
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    signIn("google", { callbackUrl: "/" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden grid-bg px-4 bg-slate-900">
      {/* Premium background gradient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[120px] animate-pulse-slow"></div>

      {/* Floating Theme Switcher */}
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Title / Logo Header */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30 text-white">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-1.5">
              ResuCraft <span className="text-xs bg-blue-500/20 text-blue-400 font-semibold px-2 py-0.5 rounded border border-blue-500/30">AI</span>
            </h1>
            <p className="text-xs text-slate-400">Resume Versioning & Optimization</p>
          </div>
        </div>

        <Card className="border border-white/10 shadow-2xl bg-zinc-950/70 backdrop-blur-2xl">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl font-extrabold text-white flex items-center justify-center gap-2">
              Welcome Back <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            </CardTitle>
            <CardDescription className="text-slate-400 text-sm">
              Access your personal resume workspace securely.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <div className="p-3 mb-4 rounded-lg bg-red-950/30 border border-red-500/40 text-red-300 text-xs font-medium animate-fade-in">
                ✕ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-400" /> Account Email
                </label>
                <Input
                  type="email"
                  required
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-600 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-400" /> Secure Passcode
                </label>
                <Input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-600 focus:ring-blue-500"
                />
              </div>

              <Button
                type="submit"
                loading={loading}
                className="w-full mt-2 font-semibold text-sm bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white py-2.5 shadow-lg shadow-blue-500/25 border-0"
              >
                Log In as Owner
              </Button>
            </form>

            {/* Google OAuth Section */}
            <div className="relative my-6 flex items-center justify-center">
              <span className="absolute w-full border-t border-zinc-800"></span>
              <span className="relative bg-zinc-950 px-3 text-xs text-zinc-500 font-medium">
                OR CONTINUE WITH
              </span>
            </div>

            <Button
              type="button"
              variant="glass"
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2 border border-zinc-800 hover:bg-zinc-900/60 bg-transparent text-slate-200 text-sm font-medium py-2.5 transition-all"
            >
              <Globe className="w-4 h-4 text-rose-500" /> Google Account
            </Button>
          </CardContent>
        </Card>

        {/* Informative onboarding footer */}
        <p className="text-[11px] text-center text-slate-500 mt-6 max-w-sm mx-auto leading-relaxed">
          💡 <strong>Tip:</strong> Don't have a Google Developer console configured? Simply set <code>ADMIN_PASSWORD=yourpasscode</code> in your <code>.env.local</code> file and log in with your passcode instantly.
        </p>
      </div>
    </div>
  );
}
