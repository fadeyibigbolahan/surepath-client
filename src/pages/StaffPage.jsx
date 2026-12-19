import { useCallback, useEffect, useState } from "react";

import {
  getStaff,
  createAdvocate,
  updateAdvocateStatus,
} from "../services/api";

/**
 * Design tokens (shared with the members, dashboard and consultations pages)
 * ink      #0F2F2C  primary buttons, admin role
 * teal     #1F9E86  active status
 * amber    #F2B84B  focus accent
 * line     #D9DFDB  borders
 * muted    #5E6B68  secondary text
 * Type: Newsreader (titles and key figures), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
};

const inputClass =
  "block w-full rounded-lg border border-[#D9DFDB] bg-white px-3.5 py-3 text-[15px] text-[#14201E] " +
  "placeholder:text-[#8A9693] transition-colors hover:border-[#B5C0BC] " +
  "focus:border-[#0F2F2C] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/30 " +
  "disabled:cursor-not-allowed disabled:bg-[#F1F4F2] disabled:text-[#8A9693]";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#D9DFDB] bg-white px-3.5 py-2 text-[14px] font-medium text-[#3E4C49] " +
  "transition-colors hover:border-[#B5C0BC] hover:bg-[#F3F6F4] hover:text-[#0F2F2C] " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2F2C] px-4 py-2 text-[14px] font-semibold text-white " +
  "transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const dangerOutlineButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-[14px] font-medium text-red-700 " +
  "transition-colors hover:border-red-300 hover:bg-red-50 " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-[14px] font-semibold text-white " +
  "transition-colors hover:bg-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-200 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

function PlusIcon() {
  return (
    <svg {...svgProps} className="h-4 w-4">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function RefreshIcon({ spinning }) {
  return (
    <svg
      {...svgProps}
      className={
        "h-4 w-4 " + (spinning ? "animate-spin motion-reduce:animate-none" : "")
      }
    >
      <path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.3 4.5l1.7-2" />
      <path d="M20 20v-4.5h-4.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg {...svgProps} className="h-5 w-5">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg {...svgProps} className="h-3.5 w-3.5">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon({ off }) {
  return (
    <svg {...svgProps} className="h-[18px] w-[18px]" strokeWidth={1.8}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

function Banner({ tone, children }) {
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={
        "flex gap-3 rounded-lg border px-4 py-3 text-[14px] leading-5 " +
        (isError
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-[#CFE6DE] bg-[#E3F1EC] text-[#14594F]")
      }
    >
      <svg
        {...svgProps}
        className={
          "mt-0.5 h-4 w-4 shrink-0 " +
          (isError ? "text-red-600" : "text-[#1F9E86]")
        }
      >
        {isError ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5M12 16.2h.01" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.3 2.4 2.4 4.6-4.9" />
          </>
        )}
      </svg>
      <span>{children}</span>
    </div>
  );
}

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loadStaff = useCallback(async () => {
    try {
      setError("");

      const result = await getStaff();

      const staffAccounts = (result.data || []).filter((member) =>
        ["admin", "advocate"].includes(member.role),
      );

      setStaff(staffAccounts);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load staff accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  // Close whichever dialog is open with Escape (unless work is in progress).
  useEffect(() => {
    if (!showForm && !confirmTarget) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (confirmTarget) {
        if (!updatingId) setConfirmTarget(null);
        return;
      }

      if (!saving) {
        setShowForm(false);
        setForm(EMPTY_FORM);
        setFormError("");
        setShowPassword(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, confirmTarget, saving, updatingId]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setShowPassword(false);
  };

  const openForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const handleCreateAdvocate = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.password
    ) {
      setFormError("Please complete all required fields.");
      return;
    }

    if (form.password.length < 12) {
      setFormError("Password must contain at least 12 characters.");
      return;
    }

    try {
      setSaving(true);

      const result = await createAdvocate({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      if (!result.success) {
        throw new Error(result.message || "Unable to create advocate account.");
      }

      setSuccess("Advocate account created successfully.");
      setShowForm(false);
      resetForm();

      await loadStaff();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          err.message ||
          "Failed to create advocate account.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Opens the confirmation dialog; the update itself runs on confirm.
  const handleStatusChange = (member) => {
    setConfirmTarget(member);
  };

  const confirmStatusChange = async () => {
    const member = confirmTarget;

    if (!member) return;

    const nextStatus = member.status === "active" ? "inactive" : "active";

    try {
      setUpdatingId(member._id);
      setError("");
      setSuccess("");

      const result = await updateAdvocateStatus(member._id, nextStatus);

      if (!result.success) {
        throw new Error(result.message || "Unable to update account.");
      }

      setSuccess(result.message);
      await loadStaff();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update advocate account.",
      );
    } finally {
      setUpdatingId("");
      setConfirmTarget(null);
    }
  };

  const advocates = staff.filter((member) => member.role === "advocate");

  const activeAdvocates = advocates.filter(
    (member) => member.status === "active",
  ).length;

  const inactiveAdvocates = advocates.filter(
    (member) => member.status === "inactive",
  ).length;

  const administrators = staff.filter(
    (member) => member.role === "admin",
  ).length;

  const metrics = [
    { label: "Total staff", value: staff.length },
    { label: "Administrators", value: administrators, dot: "bg-[#0F2F2C]" },
    { label: "Active advocates", value: activeAdvocates, dot: "bg-[#1F9E86]" },
    {
      label: "Inactive advocates",
      value: inactiveAdvocates,
      dot: "bg-[#8A9693]",
    },
  ];

  const confirmDeactivate = confirmTarget?.status === "active";
  const confirmName = confirmTarget
    ? `${confirmTarget.firstName} ${confirmTarget.lastName}`
    : "";

  return (
    <div
      className="space-y-6"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* SUCCESS / ERROR */}
      {success && <Banner tone="success">{success}</Banner>}
      {error && <Banner tone="error">{error}</Banner>}

      {/* SUMMARY */}
      <section
        aria-label="Staff summary"
        className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
      >
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, i) => (
            <div
              key={metric.label}
              className={
                "px-6 py-5 " +
                (i % 2 === 1
                  ? "border-l border-[#D9DFDB] lg:border-l-0 "
                  : "") +
                (i > 1 ? "border-t border-[#D9DFDB] lg:border-t-0 " : "") +
                (i > 0 ? "lg:border-l lg:border-[#D9DFDB]" : "")
              }
            >
              <dt className="flex items-center gap-2 text-[14px] text-[#5E6B68]">
                {metric.dot && (
                  <span
                    className={`h-2 w-2 rounded-full ${metric.dot}`}
                    aria-hidden="true"
                  />
                )}
                {metric.label}
              </dt>
              <dd
                className="mt-2 text-[2.25rem] leading-none tracking-tight text-[#14201E]"
                style={serif}
              >
                {loading ? "—" : metric.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* STAFF TABLE */}
      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
          <div>
            <h2
              className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              Registered staff
            </h2>

            <p className="mt-0.5 text-[14px] text-[#5E6B68]">
              Accounts with access to the PATH staff workspace.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadStaff}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshIcon spinning={loading} />
              {loading ? "Refreshing" : "Refresh"}
            </button>

            <button type="button" onClick={openForm} className={primaryButton}>
              <PlusIcon />
              Add advocate
            </button>
          </div>
        </div>

        {loading && staff.length === 0 ? (
          <div className="divide-y divide-[#E8EDEA]" aria-busy="true">
            {[0, 1, 2, 3].map((n) => (
              <div
                key={n}
                className="flex items-center justify-between gap-6 px-6 py-4"
              >
                <div className="space-y-2">
                  <div className="h-3.5 w-40 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
                  <div className="h-3 w-52 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
                </div>
                <div className="h-8 w-28 animate-pulse rounded-lg bg-[#EEF1EF] motion-reduce:animate-none" />
              </div>
            ))}
            <span className="sr-only">Loading staff accounts</span>
          </div>
        ) : staff.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-[15px] font-semibold text-[#14201E]">
              No staff accounts found
            </h3>

            <p className="mt-1 text-[14px] text-[#5E6B68]">
              Create an advocate account to get started.
            </p>

            <button
              type="button"
              onClick={openForm}
              className={primaryButton + " mt-5"}
            >
              <PlusIcon />
              Add advocate
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-[14px]">
              <caption className="sr-only">Registered staff</caption>

              <thead>
                <tr className="border-b border-[#D9DFDB] bg-[#F7F9F8] text-[13px] text-[#5E6B68]">
                  <th scope="col" className="px-6 py-3 font-medium">
                    Staff member
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Date created
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Last login
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8EDEA]">
                {staff.map((member) => {
                  const isActive = member.status === "active";
                  const isAdmin = member.role === "admin";

                  return (
                    <tr
                      key={member._id}
                      className="transition-colors hover:bg-[#F7F9F8]"
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-[#14201E]">
                          {member.firstName} {member.lastName}
                        </p>

                        <p className="mt-0.5 text-[13px] text-[#5E6B68]">
                          {member.email}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={
                            "inline-flex rounded-full px-3 py-1 text-[12px] font-semibold capitalize " +
                            (isAdmin
                              ? "bg-[#0F2F2C] text-white"
                              : "border border-[#D9DFDB] bg-white text-[#3E4C49]")
                          }
                        >
                          {member.role}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-[#3E4C49]">
                        {member.createdAt ? (
                          new Date(member.createdAt).toLocaleDateString()
                        ) : (
                          <span className="text-[#8A9693]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-[#3E4C49]">
                        {member.lastLoginAt ? (
                          new Date(member.lastLoginAt).toLocaleString()
                        ) : (
                          <span className="text-[#8A9693]">Never</span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold capitalize " +
                            (isActive
                              ? "bg-[#E3F1EC] text-[#14594F]"
                              : "bg-[#EEF1EF] text-[#5E6B68]")
                          }
                        >
                          <span
                            className={
                              "h-1.5 w-1.5 rounded-full " +
                              (isActive ? "bg-[#1F9E86]" : "bg-[#8A9693]")
                            }
                            aria-hidden="true"
                          />
                          {member.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        {member.role === "advocate" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(member)}
                            disabled={updatingId === member._id}
                            className={
                              isActive ? dangerOutlineButton : primaryButton
                            }
                          >
                            {updatingId === member._id
                              ? "Updating"
                              : isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#8A9693]">
                            <LockIcon />
                            Protected account
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* CREATE ADVOCATE DIALOG */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F2F2C]/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) closeForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-advocate-title"
            className="my-auto w-full max-w-xl rounded-xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D9DFDB] px-6 py-5">
              <div>
                <h2
                  id="create-advocate-title"
                  className="text-[1.375rem] leading-tight tracking-tight text-[#14201E]"
                  style={serif}
                >
                  Create an advocate account
                </h2>

                <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                  Register a new advocate for the PATH workspace.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="-mr-2 -mt-1 rounded-lg p-2 text-[#5E6B68] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:opacity-50"
                aria-label="Close"
              >
                <CloseIcon />
              </button>
            </div>

            <form
              onSubmit={handleCreateAdvocate}
              className="space-y-5 px-6 py-6"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] leading-5 text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="advocate-first-name"
                    className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                  >
                    First name
                  </label>

                  <input
                    id="advocate-first-name"
                    name="firstName"
                    value={form.firstName}
                    onChange={handleChange}
                    placeholder="First name"
                    autoComplete="off"
                    autoFocus
                    required
                    disabled={saving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="advocate-last-name"
                    className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                  >
                    Last name
                  </label>

                  <input
                    id="advocate-last-name"
                    name="lastName"
                    value={form.lastName}
                    onChange={handleChange}
                    placeholder="Last name"
                    autoComplete="off"
                    required
                    disabled={saving}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="advocate-email"
                  className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                >
                  Email address
                </label>

                <input
                  id="advocate-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="advocate@example.com"
                  autoComplete="off"
                  required
                  disabled={saving}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="advocate-password"
                  className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                >
                  Initial password
                </label>

                <div className="relative">
                  <input
                    id="advocate-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 12 characters"
                    minLength={12}
                    required
                    disabled={saving}
                    autoComplete="new-password"
                    aria-describedby="advocate-password-hint"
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

                <p
                  id="advocate-password-hint"
                  className="mt-1.5 flex items-center justify-between gap-3 text-[13px] text-[#5E6B68]"
                >
                  <span>
                    Share it securely. The advocate will be asked to change it
                    at first sign-in.
                  </span>
                  <span
                    className={
                      "shrink-0 tabular-nums " +
                      (form.password.length >= 12
                        ? "text-[#14594F]"
                        : "text-[#8A9693]")
                    }
                  >
                    {form.password.length}/12
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#D9DFDB] pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className={secondaryButton + " px-5 py-2.5"}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={primaryButton + " px-5 py-2.5"}
                >
                  {saving ? "Creating account" : "Create advocate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION DIALOG */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F2F2C]/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !updatingId) {
              setConfirmTarget(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            className="my-auto w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <h2
              id="confirm-title"
              className="text-[1.375rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              {confirmDeactivate
                ? "Deactivate account?"
                : "Reactivate account?"}
            </h2>

            <p
              id="confirm-description"
              className="mt-2 text-[15px] leading-6 text-[#3E4C49]"
            >
              {confirmDeactivate
                ? `${confirmName} will no longer be able to access PATH.`
                : `${confirmName} will be able to sign in to PATH again.`}
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={Boolean(updatingId)}
                className={secondaryButton + " px-5 py-2.5"}
                autoFocus
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmStatusChange}
                disabled={Boolean(updatingId)}
                className={
                  (confirmDeactivate ? dangerButton : primaryButton) +
                  " px-5 py-2.5"
                }
              >
                {updatingId
                  ? "Updating"
                  : confirmDeactivate
                    ? "Deactivate account"
                    : "Reactivate account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
