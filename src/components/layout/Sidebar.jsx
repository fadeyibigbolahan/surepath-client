import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/**
 * Design tokens (shared with the login pages)
 * ink      #0F2F2C  sidebar background
 * ink-soft #1B4A45  borders and hover surfaces
 * mint     #8ED6C0  icons and brand mark
 * amber    #F2B84B  active indicator + focus accent
 * Type: Newsreader (brand name), Figtree (interface)
 *
 * Responsive: a fixed column from the lg breakpoint up, a slide-in drawer
 * below it. The parent layout owns the `open` state.
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const iconProps = {
  viewBox: "0 0 24 24",
  width: 20,
  height: 20,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const icons = {
  dashboard: (
    <svg {...iconProps}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  ),
  consultations: (
    <svg {...iconProps}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5h6M9 10h6M9 14h6M9 18h3" />
    </svg>
  ),
  members: (
    <svg {...iconProps}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5" />
      <path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.3c1.8.6 3 2.2 3.3 4.7" />
    </svg>
  ),
  staff: (
    <svg {...iconProps}>
      <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.3 7 9 4.1-1.7 7-4.8 7-9V6l-7-2.5Z" />
      <path d="m9.2 12 2.1 2.1 3.6-3.8" />
    </svg>
  ),
};

function PathMark({ className = "" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#8ED6C0" fillOpacity="0.16" />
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

export default function Sidebar({ open = false, onClose = () => {} }) {
  const { user } = useAuth();

  // Drawer behaviour on small screens: Escape closes it and the page behind
  // it stops scrolling while it is open.
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const navigation = [
    {
      name: "Dashboard",
      path: "/",
      icon: icons.dashboard,
      end: true,
    },
    {
      name: "Consultations",
      path: "/consultations",
      icon: icons.consultations,
    },
    {
      name: "Members",
      path: "/members",
      icon: icons.members,
    },
  ];

  const adminNavigation = [
    {
      name: "Staff management",
      path: "/staff",
      icon: icons.staff,
    },
  ];

  const renderNavigation = (items) =>
    items.map((item) => (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.end}
        onClick={onClose}
        className={({ isActive }) =>
          "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors " +
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B84B] " +
          (isActive
            ? "bg-white/10 text-white"
            : "text-[#A9C4BD] hover:bg-white/5 hover:text-white")
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-[#F2B84B]"
                aria-hidden="true"
              />
            )}

            <span
              className={
                "flex w-5 justify-center transition-colors " +
                (isActive
                  ? "text-[#8ED6C0]"
                  : "text-[#7FA199] group-hover:text-[#8ED6C0]")
              }
            >
              {item.icon}
            </span>

            {item.name}
          </>
        )}
      </NavLink>
    ));

  return (
    <>
      {/* Backdrop (small screens only) */}
      <div
        className={
          "fixed inset-0 z-30 bg-[#0F2F2C]/55 transition-opacity duration-200 motion-reduce:transition-none lg:hidden " +
          (open ? "opacity-100" : "pointer-events-none opacity-0")
        }
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        className={
          "fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-[#0F2F2C] text-white " +
          "transition-[transform,visibility] duration-200 motion-reduce:transition-none " +
          "lg:visible lg:static lg:z-auto lg:h-full lg:translate-x-0 " +
          (open ? "translate-x-0" : "invisible -translate-x-full")
        }
        style={{
          fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <style>{FONT_IMPORT}</style>

        <div className="flex items-center gap-3 px-6 py-6">
          <PathMark className="h-10 w-10 shrink-0" />

          <div className="leading-tight">
            <h1
              className="text-[22px] tracking-tight text-white"
              style={{
                fontFamily: "'Newsreader', Georgia, serif",
                fontWeight: 600,
              }}
            >
              PATH
            </h1>
            <p className="text-[12px] text-[#9DBBB4]">Sure Path Benefits</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 ml-auto rounded-lg p-2 text-[#A9C4BD] transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B84B] lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <nav
          className="flex-1 space-y-6 overflow-y-auto px-3 pb-5 pt-2"
          aria-label="Main navigation"
        >
          <div>
            <p className="px-3 pb-2 text-[12px] font-medium text-[#7FA199]">
              Workspace
            </p>

            <div className="space-y-0.5">{renderNavigation(navigation)}</div>
          </div>

          {user?.role === "admin" && (
            <div>
              <p className="px-3 pb-2 text-[12px] font-medium text-[#7FA199]">
                Administration
              </p>

              <div className="space-y-0.5">
                {renderNavigation(adminNavigation)}
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-lg border border-white/10 px-3 py-2.5">
            <p className="text-[13px] font-semibold text-white">PATH Phase 1</p>

            <p className="mt-0.5 text-[12px] leading-5 text-[#9DBBB4]">
              Consultation, discovery, and coverage review.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
