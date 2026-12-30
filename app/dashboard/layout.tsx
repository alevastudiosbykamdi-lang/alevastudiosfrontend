
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/src/providers/query-provider";
import { logout } from "@/lib/auth-storage";
import {
  Menu,
  X,
  LayoutDashboard,
  Images,
  GalleryVertical,
  UserRound,
  ArrowLeft,
  Camera,
  Sparkles,
  Video,
  Package,
  LogOut,
} from "lucide-react";

const navigationSections = [
  {
    title: null,
    items: [{ href: "/dashboard", label: "My overview", icon: LayoutDashboard }],
  },
  {
    title: "Photography",
    items: [
      { href: "/dashboard/bookings", label: "Photography bookings", icon: Camera },
      { href: "/dashboard/selections", label: "My photo selections", icon: Images },
      { href: "/dashboard/edits", label: "My final galleries", icon: GalleryVertical },
    ],
  },
  {
    title: "Other services",
    items: [
      { href: "/dashboard/makeup", label: "Makeup bookings", icon: Sparkles },
      { href: "/dashboard/videography", label: "Videography bookings", icon: Video },
      { href: "/dashboard/rentals", label: "Rental bookings", icon: Package },
    ],
  },
  {
    title: null,
    items: [{ href: "/dashboard/profile", label: "My profile", icon: UserRound }],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isInitializing } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isInitializing && !isAuthenticated) {
      router.replace("/?auth=login");
    }
  }, [isAuthenticated, isInitializing, router]);

  const handleLogout = async () => {
    await logout();
    router.replace("/?auth=login");
  };

  if (isInitializing || !isAuthenticated) {
    return (
      <div
        className="min-h-screen bg-[#f7f0e8]"
        aria-busy="true"
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f0e8] text-[#2c2825]">
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        className="fixed left-5 top-5 z-30 border border-[#d8cdbd] bg-[#fffaf3] p-3 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Mobile backdrop */}
      {menuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col bg-[#2c2825] p-6 text-white transition-transform duration-300 lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between">
          <div>
            <Link
              href="/"
              className="font-serif text-xl tracking-[0.18em]"
            >
              ALEVA
            </Link>

            <p className="mt-1 text-[8px] uppercase tracking-[0.24em] text-white/40">
              Client dashboard
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="text-white/60 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <Link
          href="/"
          className="mt-4 inline-block flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider text-[#c89f72]"
        >
          <ArrowLeft size={12} />
          Return to website
        </Link>

        <nav className="mt-8 flex-1 space-y-6 overflow-y-auto pr-1">
          {navigationSections.map((section, sectionIndex) => (
            <div key={section.title ?? sectionIndex}>
              {section.title && (
                <p className="mb-2 px-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
                  {section.title}
                </p>
              )}

              <div className="space-y-2">
                {section.items.map(({ href, label, icon: Icon }) => {
                  const isActive =
                    pathname === href ||
                    (href !== "/dashboard" &&
                      pathname.startsWith(`${href}/`));

                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`flex items-center gap-3 border px-4 py-3 text-xs transition ${
                        isActive
                          ? "border-[#c89f72]/35 bg-[#c89f72]/15 text-white"
                          : "border-transparent text-white/55 hover:text-white"
                      }`}
                    >
                      <Icon size={16} />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Client account */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="mb-4 px-1">
            <p className="text-xs font-medium text-white">
              Client account
            </p>

            <p className="mt-1 text-[9px] text-white/40">
              Manage your Aleva experience
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 border border-transparent px-4 py-3 text-xs text-white/55 transition hover:border-red-400/20 hover:bg-red-400/10 hover:text-red-300"
          >
            <LogOut
              size={16}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            Log out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen px-5 pb-16 pt-24 md:px-10 lg:ml-[270px] lg:px-12 lg:pt-12">
        {children}
      </main>
    </div>
  );
}
