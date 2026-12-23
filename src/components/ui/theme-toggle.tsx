"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return <div className={cn("rounded-xl bg-stone-200 dark:bg-stone-800 animate-pulse", size === "sm" ? "w-8 h-8" : "w-9 h-9", className)} />;
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        "inline-flex items-center justify-center rounded-xl border transition-all",
        "border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900",
        "text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800",
        "shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
        size === "sm" ? "w-8 h-8" : "w-9 h-9",
        className
      )}
      aria-label="Toggle theme"
    >
      {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
