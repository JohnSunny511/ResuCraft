"use client";

import React from "react";
import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "./ui";
import { FileText, LogOut, User, Sparkles } from "lucide-react";
import Link from "next/link";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/50 dark:border-zinc-800/50 shadow-sm backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo Link */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform text-white">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-1">
              ResuCraft <span className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold px-1.5 py-0.2 rounded border border-blue-200/30 dark:border-blue-800/30">AI</span>
            </span>
            <p className="text-[9px] text-slate-500 dark:text-zinc-500 font-medium">Resume version controller</p>
          </div>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-4">
          <ThemeToggle />

          {session?.user && (
            <div className="flex items-center gap-3 border-l border-slate-200/60 dark:border-zinc-800/60 pl-4">
              {/* User Avatar */}
              <div className="flex items-center gap-2">
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="w-8 h-8 rounded-full border border-slate-300 dark:border-zinc-700 shadow-sm"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <User className="w-4 h-4" />
                  </div>
                )}
                
                {/* User Info (hidden on small mobile screens) */}
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 leading-tight">
                    {session.user.name || "Owner"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 truncate max-w-[120px]">
                    {session.user.email}
                  </span>
                </div>
              </div>

              {/* Logout Trigger */}
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 cursor-pointer hover:scale-105 transition-all"
                title="Log Out"
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
