"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, BookOpen, Building2, LogOut } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Project & Quotation", icon: LayoutDashboard },
  { href: "/clients", label: "Data Client", icon: Users },
  { href: "/catalog", label: "Katalog & Talent", icon: BookOpen },
  { href: "/settings", label: "Profil Perusahaan", icon: Building2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="no-print w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex-shrink-0">
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center gap-3">
          <img
            src="/images/arava-logo.jpg"
            alt="PT. ARAVA"
            className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white"
          />
          <div>
            <div className="font-bold text-slate-900 text-sm tracking-tight">PT. ARAVA CRM</div>
            <div className="text-[11px] text-slate-500">Event & Quotation System</div>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/quotations")
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:block p-4 mt-auto border-t border-slate-100 text-xs text-slate-400 space-y-3">
          <div>
            <div>PT Kreasi Momentum Indonesia</div>
            <div className="mt-0.5">Single Profile Mode</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
