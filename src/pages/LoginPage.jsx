import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Design tokens
 * ink      #0F2F2C  deep green, brand panel + primary button
 * ink-soft #1B4A45  hover / borders on the brand panel
 * mint     #8ED6C0  the "path" line and completed waypoints
 * amber    #F2B84B  the destination waypoint + focus accent
 * paper    #FAFBF9  form side background
 * line     #D9DFDB  input and divider borders
 * text     #14201E  primary text
 * muted    #5E6B68  secondary text
 *
 * Type: Newsreader (display), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const STEPS = [
  {
    title: "Understand",
    body: "Learn what each member needs and what matters most to them.",
  },
  {
    title: "Assess",
    body: "Lay out the coverage options side by side.",
  },
  {
    title: "Identify gaps",
    body: "Spot what is missing before it becomes costly.",
  },
  {
    title: "Decide",
    body: "Reach an informed choice with an advocate alongside.",
  },
];

function EyeIcon({ off }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PathMark({ className = "" }) {
  // Small brand mark: a winding route ending in a destination point.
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

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    return (
      <Navigate
        to={user.mustChangePassword ? "/change-password" : "/"}
        replace
      />
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Enter your email address and password.");
      return;
    }

    try {
      setLoading(true);

      const result = await login({
        email: form.email.trim(),
        password: form.password,
      });

      // Force advocates to change their initial password.
      if (result.user.mustChangePassword) {
        navigate("/change-password", { replace: true });
        return;
      }

      // Redirect to the originally requested page.
      const destination = location.state?.from?.pathname || "/";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "block w-full rounded-lg border border-[#D9DFDB] bg-white px-3.5 py-3 text-[15px] text-[#14201E] " +
    "placeholder:text-[#8A9693] transition-colors " +
    "hover:border-[#B5C0BC] " +
    "focus:border-[#0F2F2C] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/30 " +
    "disabled:cursor-not-allowed disabled:bg-[#F1F4F2] disabled:text-[#8A9693] " +
    "aria-[invalid=true]:border-red-500";

  return (
    <div
      className="grid min-h-screen bg-[#FAFBF9] text-[#14201E] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* Brand panel (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0F2F2C] px-14 py-12 text-white lg:flex xl:px-20">
        <div className="flex items-center gap-3">
          <PathMark className="h-10 w-10" />
          <div className="leading-tight">
            <p className="text-[15px] font-semibold">Sure Path Benefits</p>
            <p className="text-[13px] text-[#9DBBB4]">
              PATH Consultation Engine
            </p>
          </div>
        </div>

        <div className="max-w-lg">
          <h2
            className="text-[2.75rem] leading-[1.1] tracking-tight text-white"
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              fontWeight: 500,
            }}
          >
            Guide every member to the right benefits decision.
          </h2>

          <ol className="mt-12">
            {STEPS.map((step, i) => {
              const last = i === STEPS.length - 1;
              return (
                <li
                  key={step.title}
                  className="relative flex gap-5 pb-8 last:pb-0"
                >
                  {!last && (
                    <span
                      className="absolute left-[9px] top-6 h-[calc(100%-1.5rem)] w-px bg-[#8ED6C0]/40"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      "relative mt-1 h-[19px] w-[19px] shrink-0 rounded-full border-2 " +
                      (last
                        ? "border-[#F2B84B] bg-[#F2B84B] shadow-[0_0_0_6px_rgba(242,184,75,0.18)]"
                        : "border-[#8ED6C0] bg-[#0F2F2C]")
                    }
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[15px] font-semibold text-white">
                      {step.title}
                    </p>
                    <p className="mt-0.5 max-w-sm text-[14px] leading-6 text-[#A9C4BD]">
                      {step.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="text-[13px] text-[#7FA199]">
          Dedicated advocates. Clear coverage. Confident decisions.
        </p>
      </aside>

      {/* Form side */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        {/* Compact brand (mobile / tablet) */}
        <div className="flex items-center gap-3 lg:hidden">
          <PathMark className="h-9 w-9" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-[#14201E]">
              Sure Path Benefits
            </p>
            <p className="text-xs text-[#5E6B68]">PATH Consultation Engine</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1
              className="text-[2rem] leading-tight tracking-tight text-[#14201E]"
              style={{
                fontFamily: "'Newsreader', Georgia, serif",
                fontWeight: 600,
              }}
            >
              Sign in to PATH
            </h1>
            <p className="mt-2 text-[15px] leading-6 text-[#5E6B68]">
              Use your Sure Path staff account to open your workspace.
            </p>

            {error && (
              <div
                id="login-error"
                role="alert"
                className="mt-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7.5v5M12 16.2h.01" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-[#14201E]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@surepath.com"
                  autoComplete="username"
                  autoFocus
                  required
                  disabled={loading}
                  aria-invalid={error ? "true" : "false"}
                  aria-describedby={error ? "login-error" : undefined}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-[#14201E]"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    onKeyUp={(e) =>
                      setCapsLock(e.getModifierState?.("CapsLock") ?? false)
                    }
                    onBlur={() => setCapsLock(false)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={error ? "login-error" : undefined}
                    className={inputClass + " pr-12"}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-1.5 my-1.5 flex w-9 items-center justify-center rounded-md text-[#5E6B68] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40"
                  >
                    <EyeIcon off={showPassword} />
                  </button>
                </div>

                {capsLock && (
                  <p className="mt-2 text-[13px] text-amber-700" role="status">
                    Caps Lock is on.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#0F2F2C] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading && <Spinner />}
                {loading ? "Signing in" : "Sign in"}
              </button>
            </form>

            <div className="mt-8 border-t border-[#D9DFDB] pt-5">
              <p className="text-[13px] leading-5 text-[#5E6B68]">
                This workspace is for authorised Sure Path staff. If you can’t
                sign in, contact your administrator.
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#8A9693] lg:text-left">
          © {new Date().getFullYear()} Sure Path Benefits
        </p>
      </main>
    </div>
  );
}
