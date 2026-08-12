"use client";

import React, { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, useEffect } from "react";
import { useAppTheme } from "../app/providers";
import { Sun, Moon, Loader2 } from "lucide-react";

// --- BUTTON COMPONENT ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "ghost" | "glass" | "success";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  children,
  className = "",
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const baseStyle = "inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer";
  
  const variants = {
    primary: "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 focus:ring-blue-500",
    secondary: "bg-slate-200 hover:bg-slate-300 text-slate-900 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-100 focus:ring-zinc-500",
    destructive: "bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 focus:ring-red-500",
    success: "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 focus:ring-emerald-500",
    ghost: "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300",
    glass: "glass-card hover:bg-white/40 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 border-white/20 dark:border-white/10",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2 text-sm gap-2",
    lg: "px-6 py-3 text-base gap-2.5",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin text-current" />}
      {children}
    </button>
  );
}

// --- CARD COMPONENT ---
export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`glass-card rounded-xl p-5 overflow-hidden ${className}`}>{children}</div>;
}

export function CardHeader({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-1.5 mb-4 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`text-lg font-semibold tracking-tight text-slate-900 dark:text-white ${className}`}>{children}</h3>;
}

export function CardDescription({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-xs text-slate-500 dark:text-zinc-400 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`${className}`}>{children}</div>;
}

export function CardFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center mt-4 pt-4 border-t border-slate-200/50 dark:border-zinc-800/50 ${className}`}>{children}</div>;
}

// --- BADGE COMPONENT ---
interface BadgeProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "success" | "warning" | "danger" | "info";
  className?: string;
}

export function Badge({ children, variant = "primary", className = "" }: BadgeProps) {
  const styles = {
    primary: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/30",
    secondary: "bg-slate-100 text-slate-800 dark:bg-zinc-800/80 dark:text-zinc-300 border-slate-200/50 dark:border-zinc-700/50",
    success: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/30",
    warning: "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200/50 dark:border-amber-800/30",
    danger: "bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400 border-rose-200/50 dark:border-rose-800/30",
    info: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-400 border-cyan-200/50 dark:border-cyan-800/30",
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
}

// --- INPUT & TEXTAREA ---
export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`flex w-full rounded-lg border border-slate-200/80 bg-white/50 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-white dark:placeholder:text-zinc-500 ${className}`}
      {...props}
    />
  );
}

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`flex w-full rounded-lg border border-slate-200/80 bg-white/50 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-white dark:placeholder:text-zinc-500 resize-none ${className}`}
      {...props}
    />
  );
}

// --- SELECT COMPONENT ---
export function Select({ children, className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`flex w-full rounded-lg border border-slate-200/80 bg-white/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-white cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

// --- DIALOG COMPONENT ---
interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Dialog({ isOpen, onClose, title, children }: DialogProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="glass-card w-full max-w-lg rounded-2xl p-6 shadow-2xl relative z-10 border border-white/20 dark:border-white/5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4 border-b border-slate-200/50 dark:border-zinc-800/50 pb-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-all cursor-pointer font-bold px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            ✕
          </button>
        </div>
        <div className="text-slate-600 dark:text-zinc-300 text-sm">{children}</div>
      </div>
    </div>
  );
}

// --- ANIMATED THEME TOGGLE ---
export function ThemeToggle() {
  const { theme, toggleTheme } = useAppTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-slate-200/60 dark:bg-zinc-800/80 text-slate-800 dark:text-amber-400 hover:scale-105 transition-all shadow-sm cursor-pointer hover:bg-slate-200 dark:hover:bg-zinc-700"
      aria-label="Toggle Theme"
    >
      {theme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
    </button>
  );
}

// --- GLOBAL TOAST SYSTEM ---
interface ToastProps {
  message: string;
  type: "success" | "error" | "info";
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(), 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: "border-emerald-500 bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-300",
    error: "border-rose-500 bg-rose-50/95 dark:bg-rose-950/90 text-rose-800 dark:text-rose-300",
    info: "border-blue-500 bg-blue-50/95 dark:bg-blue-950/90 text-blue-800 dark:text-blue-300",
  };

  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border shadow-xl backdrop-blur-md animate-fade-in font-medium text-sm ${colors[type]}`}>
      <span>{message}</span>
      <button onClick={onClose} className="hover:opacity-75 font-bold cursor-pointer ml-2">
        ✕
      </button>
    </div>
  );
}
