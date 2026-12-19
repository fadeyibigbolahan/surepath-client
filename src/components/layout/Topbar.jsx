import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/**
 * Design tokens (shared with the sidebar and login pages)
 * ink    #0F2F2C  text on light surfaces, avatar text
 * mint   #E3F1EC  avatar background
 * amber  #F2B84B  focus accent
 * line   #D9DFDB  borders
 * muted  #5E6B68  secondary text
 * Type: Newsreader (page title), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const pageTitles = {
  "/": {
    title: "Dashboard",
    description: "Your consultation operations at a glance.",
  },
  "/consultations": {
    title: "Consultations",
    description: "Manage member consultations and review their progress.",
  },
  "/members": {
    title: "Members",
    description: "Access member information and consultation records.",
  },
  "/staff": {
    title: "Staff management",
    description: "Manage staff accounts and their access.",
  },
};

function SignOutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" />
      <path d="M15 8l4 4-4 4M19 12H9.5" />
    </svg>
  );
}

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const page = pageTitles[location.pathname] || {
    title: "Consultation workspace",
    description: "Review and manage this consultation.",
  };

  const fullName = user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
    : "Staff member";

  const initials = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await logout();

      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(
        error.response?.data?.message ||
          "Unable to sign out. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header
      className="flex min-h-20 items-center justify-between gap-4 border-b border-[#D9DFDB] bg-white px-4 sm:px-8"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          aria-controls="app-sidebar"
          className="-ml-2 rounded-lg p-2 text-[#3E4C49] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 lg:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <div className="min-w-0">
          <h2
            className="truncate text-[1.25rem] leading-tight sm:text-[1.5rem] tracking-tight text-[#14201E]"
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              fontWeight: 600,
            }}
          >
            {page.title}
          </h2>

          <p className="mt-0.5 hidden truncate text-[14px] text-[#5E6B68] sm:block">
            {page.description}
          </p>

          {logoutError && (
            <p className="mt-1 text-[13px] text-red-700" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E3F1EC] text-[14px] font-semibold text-[#0F2F2C]"
            aria-hidden="true"
          >
            {initials || "S"}
          </div>

          <div className="hidden leading-tight sm:block">
            <p className="text-[14px] font-semibold text-[#14201E]">
              {fullName}
            </p>

            <p className="mt-0.5 text-[12px] capitalize text-[#5E6B68]">
              {user?.role || "Staff"}
            </p>
          </div>
        </div>

        <span
          className="hidden h-8 w-px bg-[#D9DFDB] sm:block"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-2 rounded-lg border border-[#D9DFDB] px-3 py-2 text-[14px] font-medium text-[#3E4C49] transition-colors hover:border-[#B5C0BC] hover:bg-[#F3F6F4] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <SignOutIcon />
          <span className="hidden sm:inline">
            {loggingOut ? "Signing out" : "Sign out"}
          </span>
          <span className="sr-only sm:hidden">
            {loggingOut ? "Signing out" : "Sign out"}
          </span>
        </button>
      </div>
    </header>
  );
}
