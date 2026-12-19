import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  MessageSquare,
  UserRound,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useMemberAuth } from "../../context/MemberAuthContext";

/**
 * Design tokens (shared with the staff workspace and login pages)
 * ink     #0F2F2C  brand tile, active text, headings accents
 * mint    #E3F1EC  active item background, avatar
 * teal    #1F9E86  icon accent
 * amber   #F2B84B  active indicator + focus accent
 * paper   #F3F6F4  page background
 * line    #D9DFDB  borders
 * muted   #5E6B68  secondary text
 * Type: Newsreader (page titles, brand), Figtree (interface)
 *
 * The member sidebar is light where the staff sidebar is dark, so the two
 * workspaces are easy to tell apart at a glance.
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const navigation = [
  {
    label: "Overview",
    path: "/member/dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "My consultations",
    path: "/member/consultations",
    icon: ClipboardList,
  },
  {
    label: "Messages",
    path: "/member/messages",
    icon: MessageSquare,
  },
  {
    label: "My account",
    path: "/member/account",
    icon: UserRound,
  },
];

const pageTitles = {
  "/member/dashboard": {
    title: "Overview",
    description: "Your consultations and updates at a glance.",
  },
  "/member/consultations": {
    title: "My consultations",
    description: "Follow the progress of each consultation.",
  },
  "/member/messages": {
    title: "Messages",
    description: "Talk with your PATH advocate.",
  },
  "/member/account": {
    title: "My account",
    description: "Manage your details and sign-in.",
  },
};

function PathMark({ className = "" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#0F2F2C" />
      <path
        d="M10 29c6 0 4-9 10-9s4-9 10-9"
        stroke="#8ED6C0"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="10" cy="29" r="2.6" fill="#8ED6C0" />
      <circle cx="30" cy="11" r="3.4" fill="#F2B84B" />
    </svg>
  );
}

export default function MemberLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, member, logout } = useMemberAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const memberName =
    [member?.firstName, member?.lastName].filter(Boolean).join(" ") ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Member";

  const initials = memberName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const email = user?.email || member?.email || "";

  const page = pageTitles[location.pathname] || {
    title: "Member portal",
    description: "Your PATH consultation workspace.",
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      navigate("/member/login", { replace: true });
    } catch (error) {
      console.error("Member logout error:", error);
      setLoggingOut(false);
    }
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  // Close the drawer whenever the page changes.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Drawer behaviour on small screens: Escape closes it and the page behind
  // it stops scrolling while it is open.
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <div
      className="min-h-screen bg-[#F3F6F4] text-[#14201E]"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* Backdrop (small screens only) */}
      <div
        className={
          "fixed inset-0 z-30 bg-[#0F2F2C]/55 transition-opacity duration-200 motion-reduce:transition-none lg:hidden " +
          (mobileMenuOpen ? "opacity-100" : "pointer-events-none opacity-0")
        }
        onClick={closeMobileMenu}
        aria-hidden="true"
      />

      {/* Sidebar: fixed column on desktop, slide-in drawer on small screens */}
      <aside
        id="member-sidebar"
        className={
          "fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col border-r border-[#D9DFDB] bg-white " +
          "transition-[transform,visibility] duration-200 motion-reduce:transition-none " +
          "lg:visible lg:z-30 lg:w-64 lg:max-w-none lg:translate-x-0 lg:shadow-none " +
          (mobileMenuOpen
            ? "translate-x-0 shadow-2xl"
            : "invisible -translate-x-full")
        }
      >
        <div className="flex items-center gap-3 px-6 py-5">
          <PathMark className="h-10 w-10 shrink-0" />

          <div className="leading-tight">
            <h1
              className="text-[22px] tracking-tight text-[#14201E]"
              style={serif}
            >
              PATH
            </h1>
            <p className="text-[12px] text-[#5E6B68]">Sure Path Benefits</p>
          </div>

          <button
            type="button"
            onClick={closeMobileMenu}
            className="-mr-2 ml-auto rounded-lg p-2 text-[#5E6B68] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 pb-5 pt-2"
          aria-label="Member navigation"
        >
          <p className="px-3 pb-2 text-[12px] font-medium text-[#8A9693]">
            Your workspace
          </p>

          <div className="space-y-0.5">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition-colors " +
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B84B] " +
                    (isActive
                      ? "bg-[#E3F1EC] font-semibold text-[#0F2F2C]"
                      : "font-medium text-[#3E4C49] hover:bg-[#F3F6F4] hover:text-[#0F2F2C]")
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          className="absolute -left-3 bottom-2 top-2 w-[3px] rounded-r-full bg-[#F2B84B]"
                          aria-hidden="true"
                        />
                      )}

                      <Icon
                        size={18}
                        className={
                          isActive
                            ? "text-[#0F2F2C]"
                            : "text-[#8A9693] transition-colors group-hover:text-[#0F2F2C]"
                        }
                        aria-hidden="true"
                      />

                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#D9DFDB] p-4">
          <div className="mb-3 flex items-center gap-3 px-1">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E3F1EC] text-[14px] font-semibold text-[#0F2F2C]"
              aria-hidden="true"
            >
              {initials || "M"}
            </div>

            <div className="min-w-0 leading-tight">
              <p className="truncate text-[14px] font-semibold text-[#14201E]">
                {memberName}
              </p>
              {email && (
                <p className="mt-0.5 truncate text-[12px] text-[#5E6B68]">
                  {email}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-[#3E4C49] transition-colors hover:bg-red-50 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B84B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={18} aria-hidden="true" />
            {loggingOut ? "Signing out" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-[#D9DFDB] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="-ml-2 rounded-lg p-2 text-[#3E4C49] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 lg:hidden"
              aria-label="Open navigation"
              aria-controls="member-sidebar"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={22} />
            </button>

            <div className="min-w-0 py-3">
              <h2
                className="truncate text-[1.25rem] leading-tight tracking-tight text-[#14201E] sm:text-[1.375rem]"
                style={serif}
              >
                {page.title}
              </h2>
              <p className="mt-0.5 hidden truncate text-[13px] text-[#5E6B68] sm:block">
                {page.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-[14px] font-semibold text-[#14201E]">
                {memberName}
              </p>
              <p className="mt-0.5 text-[12px] text-[#5E6B68]">Member</p>
            </div>

            <div
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E3F1EC] text-[14px] font-semibold text-[#0F2F2C]"
              aria-hidden="true"
            >
              {initials || "M"}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
