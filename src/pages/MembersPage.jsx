import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createMember,
  getMembers,
  createConsultationCase,
  createMemberInvitation,
} from "../services/api";

/**
 * Design tokens (shared with the dashboard, consultations, sidebar and topbar)
 * ink      #0F2F2C  primary buttons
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
  phone: "",
  dateOfBirth: "",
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

function CopyIcon() {
  return (
    <svg {...svgProps} className="h-4 w-4">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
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

export default function MembersPage() {
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startingConsultation, setStartingConsultation] = useState("");
  const [invitingMember, setInvitingMember] = useState("");
  const [copyingMember, setCopyingMember] = useState("");

  const [invitationLinks, setInvitationLinks] = useState({});

  const [form, setForm] = useState(EMPTY_FORM);

  const [formError, setFormError] = useState("");

  // ======================================================
  // LOAD MEMBERS
  // ======================================================

  const loadMembers = useCallback(async () => {
    try {
      setError("");

      const result = await getMembers();
      setMembers(result.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  // Close the dialog with Escape (unless a save is in progress).
  useEffect(() => {
    if (!showForm) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        setShowForm(false);
        setForm(EMPTY_FORM);
        setFormError("");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, saving]);

  // ======================================================
  // FORM HANDLERS
  // ======================================================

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
  };

  const openForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  // ======================================================
  // CREATE MEMBER
  // ======================================================

  const handleCreateMember = async (e) => {
    e.preventDefault();

    setFormError("");
    setSuccess("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setFormError("First name and last name are required.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth || null,
      };

      const result = await createMember(payload);

      if (!result.success) {
        throw new Error(result.message || "Unable to create member.");
      }

      setSuccess("Member registered successfully.");
      setShowForm(false);
      resetForm();

      await loadMembers();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          err.message ||
          "Failed to register member.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ======================================================
  // GENERATE MEMBER INVITATION
  // ======================================================

  const handleGenerateInvitation = async (member) => {
    if (!member?._id) {
      setError("Unable to identify this member.");
      return;
    }

    if (!member.email) {
      setError("This member does not have an email address.");
      return;
    }

    try {
      setInvitingMember(member._id);
      setError("");
      setSuccess("");

      const result = await createMemberInvitation(member._id);

      if (!result.success || !result.invitation?.invitationUrl) {
        throw new Error(result.message || "Unable to generate invitation.");
      }

      setInvitationLinks((prev) => ({
        ...prev,
        [member._id]: result.invitation,
      }));

      setSuccess(
        `Invitation link generated for ${member.firstName} ${member.lastName}.`,
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to generate invitation.",
      );
    } finally {
      setInvitingMember("");
    }
  };

  // ======================================================
  // COPY INVITATION LINK
  // ======================================================

  const handleCopyInvitation = async (memberId) => {
    const invitation = invitationLinks[memberId];

    if (!invitation?.invitationUrl) {
      return;
    }

    try {
      setCopyingMember(memberId);

      await navigator.clipboard.writeText(invitation.invitationUrl);

      setSuccess("Invitation link copied successfully.");
      setError("");
    } catch (err) {
      setError("Unable to copy the invitation link. Please copy it manually.");
    } finally {
      setCopyingMember("");
    }
  };

  // ======================================================
  // START CONSULTATION
  // ======================================================

  const handleStartConsultation = async (member) => {
    if (!member?._id) {
      setError("Unable to identify this member.");
      return;
    }

    try {
      setStartingConsultation(member._id);
      setError("");
      setSuccess("");

      const memberName =
        `${member.firstName || ""} ${member.lastName || ""}`.trim();

      const result = await createConsultationCase({
        member: member._id,
        title: memberName
          ? `${memberName} - Consultation`
          : "Member Consultation",
      });

      if (!result.success || !result.data?._id) {
        throw new Error(result.message || "Failed to create consultation.");
      }

      navigate(`/consultations/${result.data._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start consultation.",
      );
    } finally {
      setStartingConsultation("");
    }
  };

  // ======================================================
  // SUMMARY
  // ======================================================

  const activeMembers = members.filter(
    (member) => member.status === "active",
  ).length;

  const metrics = [
    { label: "Total members", value: members.length },
    { label: "Active members", value: activeMembers, dot: "bg-[#1F9E86]" },
  ];

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div
      className="space-y-6"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {success && <Banner tone="success">{success}</Banner>}
      {error && <Banner tone="error">{error}</Banner>}

      {/* SUMMARY */}

      <section
        aria-label="Member summary"
        className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
      >
        <dl className="grid grid-cols-2 divide-x divide-[#D9DFDB]">
          {metrics.map((metric) => (
            <div key={metric.label} className="px-6 py-5">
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

      {/* MEMBERS TABLE */}

      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
          <div>
            <h2
              className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              Registered members
            </h2>

            <p className="mt-0.5 text-[14px] text-[#5E6B68]">
              Everyone registered in PATH, with their invitation and
              consultation actions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadMembers();
              }}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshIcon spinning={loading} />
              {loading ? "Refreshing" : "Refresh"}
            </button>

            <button type="button" onClick={openForm} className={primaryButton}>
              <PlusIcon />
              Add member
            </button>
          </div>
        </div>

        {loading && members.length === 0 ? (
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
                <div className="h-8 w-56 animate-pulse rounded-lg bg-[#EEF1EF] motion-reduce:animate-none" />
              </div>
            ))}
            <span className="sr-only">Loading members</span>
          </div>
        ) : members.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F1EC] text-[#0F2F2C]">
              <svg {...svgProps} className="h-6 w-6">
                <circle cx="12" cy="8.5" r="3.5" />
                <path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" />
              </svg>
            </div>

            <h3 className="mt-4 text-[15px] font-semibold text-[#14201E]">
              No members registered yet
            </h3>

            <p className="mt-1 text-[14px] text-[#5E6B68]">
              Register a member to send an invitation or start a consultation.
            </p>

            <button
              type="button"
              onClick={openForm}
              className={primaryButton + " mt-5"}
            >
              <PlusIcon />
              Add the first member
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-[14px]">
              <caption className="sr-only">Registered members</caption>

              <thead>
                <tr className="border-b border-[#D9DFDB] bg-[#F7F9F8] text-[13px] text-[#5E6B68]">
                  <th scope="col" className="px-6 py-3 font-medium">
                    Member
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Phone
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Registered
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8EDEA]">
                {members.map((member) => {
                  const invitation = invitationLinks[member._id];
                  const isActive = member.status === "active";

                  return (
                    <MemberRows key={member._id}>
                      <tr className="align-middle transition-colors hover:bg-[#F7F9F8]">
                        {/* MEMBER */}

                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#14201E]">
                            {member.firstName} {member.lastName}
                          </p>

                          <p className="mt-0.5 text-[13px] text-[#5E6B68]">
                            {member.email || "No email recorded"}
                          </p>
                        </td>

                        {/* PHONE */}

                        <td className="px-4 py-4 text-[#3E4C49]">
                          {member.phone || (
                            <span className="text-[#8A9693]">Not provided</span>
                          )}
                        </td>

                        {/* DATE REGISTERED */}

                        <td className="px-4 py-4 text-[#3E4C49]">
                          {member.createdAt ? (
                            new Date(member.createdAt).toLocaleDateString()
                          ) : (
                            <span className="text-[#8A9693]">—</span>
                          )}
                        </td>

                        {/* STATUS */}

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
                            {member.status || "Unknown"}
                          </span>
                        </td>

                        {/* ACTIONS */}

                        <td className="px-6 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            {/* GENERATE INVITATION */}

                            <button
                              type="button"
                              onClick={() => handleGenerateInvitation(member)}
                              disabled={
                                invitingMember === member._id ||
                                !member.email ||
                                member.status === "inactive"
                              }
                              className={secondaryButton}
                            >
                              {invitingMember === member._id
                                ? "Generating"
                                : invitation
                                  ? "Generate new link"
                                  : "Generate invitation"}
                            </button>

                            {/* START CONSULTATION */}

                            <button
                              type="button"
                              onClick={() => handleStartConsultation(member)}
                              disabled={
                                startingConsultation === member._id ||
                                member.status === "inactive"
                              }
                              className={primaryButton}
                            >
                              {startingConsultation === member._id
                                ? "Creating"
                                : "Start consultation"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* GENERATED INVITATION */}

                      {invitation && (
                        <tr className="bg-[#F3F9F6]">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                              <div className="min-w-0 flex-1 basis-80">
                                <div className="flex items-center gap-2">
                                  <p className="text-[13px] font-semibold text-[#14594F]">
                                    Invitation link
                                  </p>

                                  <span className="rounded-full bg-[#FDF6E3] px-2 py-0.5 text-[11px] font-semibold text-[#7A5A12]">
                                    Pending
                                  </span>
                                </div>

                                <p className="mt-2 break-all rounded-md border border-[#CFE6DE] bg-white px-3 py-2 text-[13px] leading-5 text-[#3E4C49]">
                                  {invitation.invitationUrl}
                                </p>

                                <p className="mt-2 text-[13px] text-[#5E6B68]">
                                  Expires{" "}
                                  {invitation.expiresAt
                                    ? new Date(
                                        invitation.expiresAt,
                                      ).toLocaleString()
                                    : "48 hours after generation"}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleCopyInvitation(member._id)}
                                disabled={copyingMember === member._id}
                                className={secondaryButton}
                              >
                                <CopyIcon />
                                {copyingMember === member._id
                                  ? "Copying"
                                  : "Copy link"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </MemberRows>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ADD MEMBER DIALOG */}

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
            aria-labelledby="add-member-title"
            className="my-auto w-full max-w-xl rounded-xl bg-white shadow-2xl"
          >
            {/* DIALOG HEADER */}

            <div className="flex items-start justify-between gap-4 border-b border-[#D9DFDB] px-6 py-5">
              <div>
                <h2
                  id="add-member-title"
                  className="text-[1.375rem] leading-tight tracking-tight text-[#14201E]"
                  style={serif}
                >
                  Register a new member
                </h2>

                <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                  Add the member’s basic details. You can invite them to the
                  portal afterwards.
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

            {/* MEMBER FORM */}

            <form onSubmit={handleCreateMember} className="space-y-5 px-6 py-6">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] leading-5 text-red-800"
                >
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {/* FIRST NAME */}

                <div>
                  <label
                    htmlFor="member-first-name"
                    className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                  >
                    First name
                  </label>

                  <input
                    id="member-first-name"
                    type="text"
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

                {/* LAST NAME */}

                <div>
                  <label
                    htmlFor="member-last-name"
                    className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
                  >
                    Last name
                  </label>

                  <input
                    id="member-last-name"
                    type="text"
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

              {/* EMAIL */}

              <div>
                <label
                  htmlFor="member-email-input"
                  className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium text-[#14201E]"
                >
                  Email address
                  <span className="text-[12px] font-normal text-[#8A9693]">
                    Optional
                  </span>
                </label>

                <input
                  id="member-email-input"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="member@example.com"
                  autoComplete="off"
                  disabled={saving}
                  className={inputClass}
                />

                <p className="mt-1.5 text-[13px] text-[#5E6B68]">
                  An email address is needed to send a portal invitation.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* PHONE */}

                <div>
                  <label
                    htmlFor="member-phone"
                    className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium text-[#14201E]"
                  >
                    Phone number
                    <span className="text-[12px] font-normal text-[#8A9693]">
                      Optional
                    </span>
                  </label>

                  <input
                    id="member-phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Phone number"
                    autoComplete="off"
                    disabled={saving}
                    className={inputClass}
                  />
                </div>

                {/* DATE OF BIRTH */}

                <div>
                  <label
                    htmlFor="member-dob"
                    className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium text-[#14201E]"
                  >
                    Date of birth
                    <span className="text-[12px] font-normal text-[#8A9693]">
                      Optional
                    </span>
                  </label>

                  <input
                    id="member-dob"
                    type="date"
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={handleChange}
                    max={new Date().toISOString().split("T")[0]}
                    disabled={saving}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* FORM ACTIONS */}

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
                  {saving ? "Registering" : "Register member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Groups a member's row with its optional invitation row inside <tbody>.
function MemberRows({ children }) {
  return <>{children}</>;
}
