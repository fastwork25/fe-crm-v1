"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import {
  Inbox, Users, BarChart3, Building2, CheckSquare,
  Shield, UserCog, LogOut, SquareKanban, User, X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const navItems = [
  { href: "/dashboard", label: "Inbox", icon: Inbox, permission: "inbox.view" },
  { href: "/dashboard/contacts", label: "Contacts", icon: Users, permission: "contact.view" },
  { href: "/dashboard/companies", label: "Companies", icon: Building2, permission: "contact.view" },
  { href: "/dashboard/pipeline", label: "Pipeline", icon: SquareKanban, permission: "deal.view" },
  { href: "/dashboard/activities", label: "Activities", icon: CheckSquare, permission: "activity.view" },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3, permission: "analytics.view" },
  { href: "/dashboard/users", label: "Users", icon: UserCog, permission: "user.manage" },
  { href: "/dashboard/roles", label: "Roles", icon: Shield, permission: "role.manage" },
  { href: "/dashboard/profile", label: "Profile", icon: User, permission: null },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { user, logout, hasPermission } = useAuthStore();

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}

      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-50 h-screen w-[260px]",
          "bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800",
          "flex flex-col transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow-sm shadow-brand-600/30">
              <SquareKanban className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-stone-900 dark:text-stone-50 text-sm tracking-tight">CRM Dashboard</p>
              <p className="text-[11px] text-stone-500">Business</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 py-3 px-2.5 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            if (item.permission && !hasPermission(item.permission)) return null;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                    : "text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                )}
              >
                <Icon className={cn("w-[18px] h-[18px] shrink-0", isActive && "text-brand-600 dark:text-brand-400")} strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-stone-200 dark:border-stone-800 space-y-2">
          <div className="flex items-center gap-2.5 px-1">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover border border-stone-200 dark:border-stone-700" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-700 dark:text-brand-300 font-medium text-xs">
                {user?.full_name?.[0] || user?.email?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-stone-900 dark:text-stone-50 truncate">
                {user?.full_name || user?.email}
              </p>
              <p className="text-[11px] text-stone-500 truncate">{user?.roles?.[0] || "User"}</p>
            </div>
            <ThemeToggle size="sm" />
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] text-stone-500 hover:bg-red-50 hover:text-red-600 dark:text-stone-400 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}
