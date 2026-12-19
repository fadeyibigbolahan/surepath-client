import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Send,
  UserRound,
  LoaderCircle,
  ChevronUp,
  Lock,
} from "lucide-react";

import {
  getMemberConsultationById,
  getMemberDiscoveryDetails,
  getMemberCoverageBlueprint,
  getMemberVerificationDetails,
  getMemberDecisionGate,
  getMemberConversationMessages,
  sendMemberConversationMessage,
  markMemberConversationAsRead,
} from "../../services/api";

// ======================================================
// DESIGN TOKENS
// ink #0F2F2C · teal #1F9E86 · amber #F2B84B
// line #D9DFDB · divider #E8EDEA · muted #5E6B68
// Type: Newsreader (titles, key figures), Figtree (interface)
// ======================================================

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const SERIF = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 disabled:cursor-not-allowed disabled:opacity-50";

const BTN_PRIMARY = `${BTN_BASE} bg-[#0F2F2C] text-white hover:bg-[#1B4A45] disabled:hover:bg-[#0F2F2C]`;

const BTN_SECONDARY = `${BTN_BASE} border border-[#D9DFDB] bg-white text-[#0F2F2C] hover:bg-[#F7F9F8] disabled:hover:bg-white`;

const TONES = {
  success: "border-[#BFE0D6] bg-[#E3F1EC] text-[#14594F]",
  warning: "border-[#F0DDA8] bg-[#FDF6E3] text-[#7A5A12]",
  error: "border-red-200 bg-red-50 text-red-800",
  neutral: "border-[#D9DFDB] bg-[#F7F9F8] text-[#14201E]",
};

const PILL_TONES = {
  teal: { pill: "bg-[#E3F1EC] text-[#14594F]", dot: "bg-[#1F9E86]" },
  amber: { pill: "bg-[#FDF6E3] text-[#7A5A12]", dot: "bg-[#F2B84B]" },
  ink: { pill: "bg-[#E4EAE8] text-[#0F2F2C]", dot: "bg-[#0F2F2C]" },
  neutral: { pill: "bg-[#EEF1EF] text-[#5E6B68]", dot: "bg-[#8A9693]" },
};

// ======================================================
// HELPERS
// ======================================================

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatLabel = (value) => {
  if (!value) return "Not available";

  return value
    .toString()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getStatusTone = (status) => {
  switch (status) {
    case "completed":
    case "closed":
      return "ink";

    case "verified":
    case "approved":
    case "ready":
    case "ready_for_next_stage":
    case "in_progress":
    case "open":
      return "teal";

    case "requires_follow_up":
    case "on_hold":
      return "amber";

    default:
      return "neutral";
  }
};

// ======================================================
// SHARED COMPONENTS
// ======================================================

function Shell({ children }) {
  return (
    <div
      className="mx-auto max-w-7xl space-y-6 pb-12"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>
      {children}
    </div>
  );
}

function Card({ children, id }) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
    >
      {children}
    </section>
  );
}

function CardHeader({ title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
      <div className="min-w-0">
        <h2
          className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
          style={SERIF}
        >
          {title}
        </h2>

        {description && (
          <p className="mt-0.5 max-w-3xl text-[14px] leading-6 text-[#5E6B68]">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function StatusBadge({ status }) {
  const tone = PILL_TONES[getStatusTone(status)];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold ${tone.pill}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${tone.dot}`}
        aria-hidden="true"
      />
      {formatLabel(status)}
    </span>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-[15px] font-semibold text-[#14201E]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[14px] text-[#5E6B68]">
        {description}
      </p>
    </div>
  );
}

function Notice({ tone = "success", title, message }) {
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex gap-3 rounded-lg border px-4 py-3 text-[14px] leading-5 ${TONES[tone]}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="mt-0.5 h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        {tone === "success" ? (
          <path d="m8.5 12.3 2.4 2.4 4.6-4.9" />
        ) : (
          <path d="M12 7.5v5M12 16.2h.01" />
        )}
      </svg>

      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? "mt-0.5" : ""}>{message}</p>
      </div>
    </div>
  );
}

// Key figures in one divided strip.
function MetricStrip({ items, label }) {
  return (
    <dl
      aria-label={label}
      className="grid grid-cols-2 divide-[#D9DFDB] border-b border-[#D9DFDB] lg:grid-cols-4 lg:divide-x"
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={
            "px-6 py-5 " +
            (i % 2 === 1 ? "border-l border-[#D9DFDB] lg:border-l-0 " : "") +
            (i > 1 ? "border-t border-[#D9DFDB] lg:border-t-0" : "")
          }
        >
          <dt className="text-[14px] text-[#5E6B68]">{item.label}</dt>
          <dd
            className="mt-2 text-[2.25rem] leading-none tracking-tight text-[#14201E]"
            style={SERIF}
          >
            {item.value ?? 0}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProgressBar({ percentage, label, color = "bg-[#1F9E86]" }) {
  const value = Math.min(100, Math.max(0, percentage ?? 0));

  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-[#EEF1EF]"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full transition-all motion-reduce:transition-none ${color}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatusIcon({ done, label }) {
  return done ? (
    <CheckCircle2
      size={18}
      strokeWidth={2}
      className="shrink-0 text-[#1F9E86]"
      aria-label={label}
    />
  ) : (
    <Clock3
      size={18}
      strokeWidth={2}
      className="shrink-0 text-[#C9962B]"
      aria-label={label}
    />
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function MemberConsultationDetailPage() {
  const { id: caseId } = useParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  const [consultation, setConsultation] = useState(null);
  const [discovery, setDiscovery] = useState(null);
  const [blueprint, setBlueprint] = useState(null);
  const [verification, setVerification] = useState(null);
  const [decisionGate, setDecisionGate] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [messageInput, setMessageInput] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState("");

  const [sectionErrors, setSectionErrors] = useState({});

  // ----------------------------------------------------
  // LOAD CONSULTATION RESOURCES
  // ----------------------------------------------------

  const loadConsultation = useCallback(
    async (showLoader = true) => {
      if (!caseId) {
        setPageError("Consultation ID is missing.");
        setLoading(false);
        return;
      }

      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setPageError("");
      setSectionErrors({});

      try {
        const results = await Promise.allSettled([
          getMemberConsultationById(caseId),
          getMemberDiscoveryDetails(caseId),
          getMemberCoverageBlueprint(caseId),
          getMemberVerificationDetails(caseId),
          getMemberDecisionGate(caseId),
          getMemberConversationMessages(caseId),
        ]);

        const [
          consultationResult,
          discoveryResult,
          blueprintResult,
          verificationResult,
          gateResult,
          conversationResult,
        ] = results;

        if (consultationResult.status === "rejected") {
          throw consultationResult.reason;
        }

        const consultationData = consultationResult.value?.consultation;

        if (!consultationData) {
          throw new Error("Consultation information could not be loaded.");
        }

        setConsultation(consultationData);

        const errors = {};

        if (discoveryResult.status === "fulfilled") {
          setDiscovery(discoveryResult.value?.data || null);
        } else {
          setDiscovery(null);
          errors.discovery = "Unable to load Discovery information.";
        }

        if (blueprintResult.status === "fulfilled") {
          setBlueprint(blueprintResult.value?.data || null);
        } else {
          setBlueprint(null);
          errors.blueprint = "Unable to load Coverage Blueprint.";
        }

        if (verificationResult.status === "fulfilled") {
          setVerification(verificationResult.value?.data || null);
        } else {
          setVerification(null);
          errors.verification = "Unable to load verification progress.";
        }

        if (gateResult.status === "fulfilled") {
          setDecisionGate(gateResult.value?.data || null);
        } else {
          setDecisionGate(null);
          errors.decisionGate = "Unable to load decision milestones.";
        }

        if (conversationResult.status === "fulfilled") {
          const conversationData = conversationResult.value;

          setConversation(conversationData?.conversation || null);
          setMessages(conversationData?.messages || []);
        } else {
          setConversation(null);
          setMessages([]);
          errors.conversation = "Unable to load your messages.";
        }

        setSectionErrors(errors);
      } catch (error) {
        console.error("Member consultation loading error:", error);

        setPageError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load this consultation.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [caseId],
  );

  useEffect(() => {
    loadConsultation(true);
  }, [loadConsultation]);

  // ----------------------------------------------------
  // MARK MESSAGES AS READ
  // ----------------------------------------------------

  useEffect(() => {
    if (!caseId || !messages.length) return;

    markMemberConversationAsRead(caseId).catch((error) => {
      console.error("Unable to mark messages as read:", error);
    });
  }, [caseId, messages.length]);

  // ----------------------------------------------------
  // SEND MESSAGE
  // ----------------------------------------------------

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const content = messageInput.trim();

    if (!content || sendingMessage) return;

    if (content.length > 5000) {
      setMessageError("Messages cannot exceed 5,000 characters.");
      return;
    }

    if (!consultation?.conversation?.canMessage) {
      setMessageError(
        "Messaging is currently unavailable for this consultation.",
      );
      return;
    }

    setSendingMessage(true);
    setMessageError("");

    try {
      const response = await sendMemberConversationMessage(caseId, content);

      const sentMessage = response.data;

      if (sentMessage) {
        setMessages((previous) => {
          const alreadyExists = previous.some(
            (item) => item._id === sentMessage._id,
          );

          return alreadyExists ? previous : [...previous, sentMessage];
        });
      }

      setMessageInput("");
      await loadConsultation(false);
    } catch (error) {
      console.error("Send member message error:", error);

      setMessageError(
        error.response?.data?.message || "Unable to send your message.",
      );
    } finally {
      setSendingMessage(false);
    }
  };

  // ======================================================
  // LOADING STATE
  // ======================================================

  if (loading) {
    return (
      <Shell>
        <Card>
          <div className="space-y-3 px-6 py-6" aria-busy="true">
            <div className="h-5 w-64 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
            <div className="h-3.5 w-48 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
            <div className="h-3.5 w-full max-w-md animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
            <span className="sr-only">Loading consultation workspace</span>
          </div>
        </Card>
      </Shell>
    );
  }

  // ======================================================
  // ERROR STATE
  // ======================================================

  if (pageError || !consultation) {
    return (
      <Shell>
        <Card>
          <div className="space-y-4 px-6 py-6">
            <h2
              className="text-[1.25rem] leading-tight text-[#14201E]"
              style={SERIF}
            >
              Unable to open consultation
            </h2>

            <Notice
              tone="error"
              message={pageError || "Consultation information is unavailable."}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => loadConsultation(true)}
                className={BTN_PRIMARY}
              >
                Try again
              </button>

              <Link to="/member/consultations" className={BTN_SECONDARY}>
                Back to consultations
              </Link>
            </div>
          </div>
        </Card>
      </Shell>
    );
  }

  // ======================================================
  // DERIVED DATA
  // ======================================================

  const advocateName = consultation.advocate
    ? `${consultation.advocate.firstName || ""} ${
        consultation.advocate.lastName || ""
      }`.trim()
    : "Not assigned";

  const discoverySummary = discovery?.summary || {};
  const verificationSummary = verification?.summary || {};

  const conversationOpen =
    conversation?.conversation?.status === "open" ||
    consultation.conversation?.status === "open";

  const canMessage =
    Boolean(consultation.conversation?.canMessage) && conversationOpen;

  const gateIsPositive = [
    "ready",
    "ready_for_next_stage",
    "completed",
  ].includes(decisionGate?.memberStatus);

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <Shell>
      {/* ==================================================
          HEADER
      ================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/member/consultations"
            className="mb-3 inline-flex items-center gap-2 rounded text-[14px] font-medium text-[#5E6B68] transition-colors hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to my consultations
          </Link>

          <h1
            className="text-[1.75rem] leading-tight tracking-tight text-[#14201E]"
            style={SERIF}
          >
            {consultation.title || "Consultation"}
          </h1>

          <p className="mt-1 text-[14px] text-[#5E6B68]">
            View your consultation progress and communicate with your advocate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadConsultation(false)}
          disabled={refreshing}
          className={BTN_SECONDARY}
        >
          <RefreshCw
            size={16}
            className={
              refreshing ? "animate-spin motion-reduce:animate-none" : ""
            }
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {/* ==================================================
          CONSULTATION OVERVIEW
      ================================================== */}

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-stretch lg:justify-between">
          <div className="space-y-3 px-6 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={consultation.status} />
              <StatusBadge status={consultation.stage} />
            </div>

            <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[14px]">
              <div>
                <dt className="text-[#5E6B68]">Created</dt>
                <dd className="font-medium text-[#14201E]">
                  {formatDate(consultation.createdAt)}
                </dd>
              </div>

              <div>
                <dt className="text-[#5E6B68]">Last updated</dt>
                <dd className="font-medium text-[#14201E]">
                  {formatDate(consultation.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center gap-3 border-t border-[#D9DFDB] px-6 py-5 lg:min-w-72 lg:border-l lg:border-t-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E4EAE8] text-[#0F2F2C]"
              aria-hidden="true"
            >
              <UserRound size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-[14px] text-[#5E6B68]">
                Your consultation advocate
              </p>
              <p className="text-[15px] font-medium text-[#14201E]">
                {advocateName}
              </p>
              {consultation.advocate?.email && (
                <p className="truncate text-[13px] text-[#5E6B68]">
                  {consultation.advocate.email}
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* ==================================================
          DISCOVERY
      ================================================== */}

      <Card id="discovery">
        <CardHeader
          title="Discovery"
          description="Review the information and responses recorded during your consultation."
        />

        {sectionErrors.discovery ? (
          <EmptyState
            title="Discovery unavailable"
            description={sectionErrors.discovery}
          />
        ) : discovery ? (
          <>
            <div className="border-b border-[#D9DFDB] px-6 py-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold text-[#14201E]">
                    Consultation stage progress
                  </p>
                  <p className="mt-0.5 max-w-xl text-[14px] text-[#5E6B68]">
                    This represents your current workflow stage, not the
                    percentage of questions answered.
                  </p>
                </div>

                <span
                  className="text-[2.25rem] leading-none tracking-tight text-[#14201E]"
                  style={SERIF}
                >
                  {discovery.progress?.percentage ?? 0}%
                </span>
              </div>

              <div className="mt-4">
                <ProgressBar
                  percentage={discovery.progress?.percentage}
                  label="Consultation stage progress"
                />
              </div>

              <p className="mt-2 text-[13px] text-[#5E6B68]">
                Stage {discovery.progress?.stageNumber ?? 1} of{" "}
                {discovery.progress?.totalStages ?? 4}
              </p>
            </div>

            <MetricStrip
              label="Discovery summary"
              items={[
                {
                  label: "Identified topics",
                  value: discoverySummary.identifiedTopics,
                },
                {
                  label: "Outstanding information",
                  value: discoverySummary.outstandingInformation,
                },
                {
                  label: "Resolved information",
                  value: discoverySummary.resolvedInformation,
                },
                {
                  label: "Verified topics",
                  value: discoverySummary.verifiedTopics,
                },
              ]}
            />

            {/* Discovery topics */}

            <div className="border-b border-[#E8EDEA] px-6 pt-5">
              <h3 className="text-[15px] font-semibold text-[#14201E]">
                Identified topics
              </h3>
            </div>

            {discovery.topics?.length ? (
              <ul className="divide-y divide-[#E8EDEA]">
                {discovery.topics.map((topic, index) => (
                  <li
                    key={`${topic.topic}-${index}`}
                    className="flex items-center justify-between gap-3 px-6 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-[#14201E]">
                        {formatLabel(topic.topic)}
                      </p>
                      <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                        Priority: {formatLabel(topic.priority)}
                      </p>
                    </div>

                    <span className="flex items-center gap-2 text-[13px] text-[#5E6B68]">
                      {topic.verified ? "Verified" : "Pending"}
                      <StatusIcon
                        done={topic.verified}
                        label={topic.verified ? "Verified" : "Pending"}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No topics recorded yet"
                description="Your identified Discovery topics will appear here."
              />
            )}

            {/* Information status */}

            <div className="grid border-t border-[#E8EDEA] lg:grid-cols-2 lg:divide-x lg:divide-[#E8EDEA]">
              <div className="px-6 py-5">
                <h3 className="mb-3 text-[15px] font-semibold text-[#14201E]">
                  Outstanding information
                </h3>

                {discovery.outstandingInformation?.length ? (
                  <ul className="divide-y divide-[#E8EDEA]">
                    {discovery.outstandingInformation.map((item, index) => (
                      <li
                        key={`${item.field}-${index}`}
                        className="flex items-center gap-3 py-2.5 text-[14px] text-[#14201E]"
                      >
                        <Clock3
                          size={16}
                          className="shrink-0 text-[#C9962B]"
                          aria-hidden="true"
                        />
                        {formatLabel(item.field)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[14px] text-[#5E6B68]">
                    No outstanding information at this time.
                  </p>
                )}
              </div>

              <div className="border-t border-[#E8EDEA] px-6 py-5 lg:border-t-0">
                <h3 className="mb-3 text-[15px] font-semibold text-[#14201E]">
                  Completed information
                </h3>

                {discovery.completedInformation?.length ? (
                  <ul className="divide-y divide-[#E8EDEA]">
                    {discovery.completedInformation.map((item, index) => (
                      <li
                        key={`${item.field}-${index}`}
                        className="flex items-center gap-3 py-2.5 text-[14px] text-[#14201E]"
                      >
                        <CheckCircle2
                          size={16}
                          className="shrink-0 text-[#1F9E86]"
                          aria-hidden="true"
                        />
                        {formatLabel(item.field)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[14px] text-[#5E6B68]">
                    No completed information recorded yet.
                  </p>
                )}
              </div>
            </div>

            {/* Formal questions and responses */}

            <div className="border-t border-[#E8EDEA] px-6 pt-5 pb-3">
              <h3 className="text-[15px] font-semibold text-[#14201E]">
                Discovery history
              </h3>
            </div>

            {discovery.entries?.length ? (
              <ul className="divide-y divide-[#E8EDEA] border-t border-[#E8EDEA]">
                {discovery.entries.map((entry) => (
                  <li key={entry.id} className="px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={entry.type} />

                        {entry.topic && (
                          <span className="text-[13px] font-medium text-[#5E6B68]">
                            {formatLabel(entry.topic)}
                          </span>
                        )}
                      </div>

                      <span className="text-[13px] text-[#5E6B68]">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-[14px] leading-6 text-[#14201E]">
                      {entry.content}
                    </p>

                    <p className="mt-2 text-[13px] text-[#5E6B68]">
                      Recorded by {formatLabel(entry.recordedBy)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No Discovery history yet"
                description="Formal questions and responses will appear here as your consultation progresses."
              />
            )}
          </>
        ) : (
          <EmptyState
            title="Discovery has not started"
            description="Your Discovery information will appear here when available."
          />
        )}
      </Card>

      {/* ==================================================
          COVERAGE BLUEPRINT
      ================================================== */}

      <Card id="coverage-blueprint">
        <CardHeader
          title="Coverage Blueprint"
          description="Your coverage needs and priorities identified during consultation."
        />

        {sectionErrors.blueprint ? (
          <EmptyState
            title="Coverage Blueprint unavailable"
            description={sectionErrors.blueprint}
          />
        ) : blueprint?.blueprintAvailable && blueprint.blueprint ? (
          <>
            <div className="px-6 pt-5">
              <Notice
                tone="success"
                message="Your Coverage Blueprint is available."
              />
            </div>

            <dl className="mt-5 divide-y divide-[#E8EDEA] border-t border-[#E8EDEA]">
              {[
                {
                  label: "Member priorities",
                  value: blueprint.blueprint.memberPriorities,
                },
                {
                  label: "Current coverage",
                  value: blueprint.blueprint.currentCoverage,
                },
                {
                  label: "Provider needs",
                  value: blueprint.blueprint.providerNeeds,
                },
                {
                  label: "Prescription needs",
                  value: blueprint.blueprint.prescriptionNeeds,
                },
                {
                  label: "Member concerns",
                  value: blueprint.blueprint.memberConcerns,
                },
              ].map((item) => (
                <div key={item.label} className="px-6 py-4">
                  <dt className="text-[14px] text-[#5E6B68]">{item.label}</dt>

                  <dd className="mt-1 text-[14px] leading-6 text-[#14201E]">
                    {Array.isArray(item.value) ? (
                      item.value.length ? (
                        <ul className="list-inside list-disc space-y-1">
                          {item.value.map((value, index) => (
                            <li key={index}>
                              {typeof value === "object"
                                ? JSON.stringify(value)
                                : String(value)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        "No information recorded."
                      )
                    ) : item.value && typeof item.value === "object" ? (
                      <pre className="whitespace-pre-wrap break-words font-sans">
                        {JSON.stringify(item.value, null, 2)}
                      </pre>
                    ) : item.value ? (
                      <span className="whitespace-pre-wrap">
                        {String(item.value)}
                      </span>
                    ) : (
                      "No information recorded."
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <EmptyState
            title="Coverage Blueprint not available yet"
            description={
              blueprint?.message ||
              "Your Coverage Blueprint will become available when it is ready for you to view."
            }
          />
        )}
      </Card>

      {/* ==================================================
          VERIFICATION
      ================================================== */}

      <Card id="verification">
        <CardHeader
          title="Verification"
          description="Track the progress of your consultation information verification."
        />

        {sectionErrors.verification ? (
          <EmptyState
            title="Verification unavailable"
            description={sectionErrors.verification}
          />
        ) : verification ? (
          <>
            <MetricStrip
              label="Verification summary"
              items={[
                { label: "Total items", value: verificationSummary.total },
                { label: "Verified", value: verificationSummary.verified },
                { label: "Pending", value: verificationSummary.pending },
                {
                  label: "Action required",
                  value: verificationSummary.requiresFollowUp,
                },
              ]}
            />

            <div className="border-b border-[#E8EDEA] px-6 py-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-[14px]">
                <span className="text-[#5E6B68]">Verification completion</span>
                <span className="font-semibold text-[#14201E]">
                  {verificationSummary.percentage ?? 0}%
                </span>
              </div>

              <ProgressBar
                percentage={verificationSummary.percentage}
                label="Verification completion"
              />
            </div>

            {verification.verifications?.length ? (
              <ul className="divide-y divide-[#E8EDEA]">
                {verification.verifications.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-[#14201E]">
                        {item.label || formatLabel(item.topic)}
                      </p>

                      <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                        {formatLabel(item.topic)}
                      </p>

                      <p className="mt-1 text-[13px] text-[#5E6B68]">
                        Updated {formatDate(item.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.actionRequired && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF6E3] px-3 py-1 text-[12px] font-semibold text-[#7A5A12]">
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-[#F2B84B]"
                            aria-hidden="true"
                          />
                          Action required
                        </span>
                      )}

                      <StatusBadge status={item.status} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No verification items yet"
                description="Verification items will appear here when they are created."
              />
            )}
          </>
        ) : (
          <EmptyState
            title="Verification has not started"
            description="Your verification progress will appear here when available."
          />
        )}
      </Card>

      {/* ==================================================
          DECISION MILESTONES
      ================================================== */}

      <Card id="milestones">
        <CardHeader
          title="Decision milestones"
          description="Follow the key milestones in your consultation journey."
        />

        {sectionErrors.decisionGate ? (
          <EmptyState
            title="Milestones unavailable"
            description={sectionErrors.decisionGate}
          />
        ) : decisionGate ? (
          <>
            <div className="px-6 py-5">
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-4 ${
                  gateIsPositive ? TONES.success : TONES.neutral
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold">
                    Consultation readiness
                  </p>

                  <p className="mt-0.5 text-[14px]">{decisionGate.message}</p>
                </div>

                <StatusBadge status={decisionGate.memberStatus} />
              </div>
            </div>

            <ul className="divide-y divide-[#E8EDEA] border-t border-[#E8EDEA]">
              {decisionGate.milestones?.map((milestone) => (
                <li key={milestone.key} className="flex gap-3 px-6 py-4">
                  <div className="mt-0.5">
                    <StatusIcon
                      done={milestone.status === "completed"}
                      label={formatLabel(milestone.status)}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[15px] font-medium text-[#14201E]">
                        {milestone.label}
                      </h3>

                      <StatusBadge status={milestone.status} />
                    </div>

                    <p className="mt-1 text-[14px] leading-6 text-[#5E6B68]">
                      {milestone.message}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="flex items-start gap-2 border-t border-[#E8EDEA] px-6 py-4 text-[13px] leading-5 text-[#5E6B68]">
              <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              Reaching a decision milestone does not mean that all final
              approvals have been completed.
            </p>
          </>
        ) : (
          <EmptyState
            title="No decision milestones available"
            description="Your consultation milestones will appear here."
          />
        )}
      </Card>

      {/* ==================================================
          CONVERSATION
      ================================================== */}

      <Card id="messages">
        <CardHeader
          title="Messages with your advocate"
          description="Communicate directly with your assigned consultation advocate."
          action={
            <StatusBadge
              status={
                conversation?.conversation?.status ||
                consultation.conversation?.status ||
                "not_created"
              }
            />
          }
        />

        <div className="max-h-[520px] min-h-[250px] space-y-4 overflow-y-auto bg-[#F7F9F8] px-4 py-5 sm:px-6">
          {sectionErrors.conversation ? (
            <EmptyState
              title="Messages unavailable"
              description={sectionErrors.conversation}
            />
          ) : messages.length ? (
            messages.map((message) => {
              const isMember = message.senderType === "member";

              const senderName = message.sender
                ? `${message.sender.firstName || ""} ${
                    message.sender.lastName || ""
                  }`.trim()
                : isMember
                  ? "You"
                  : "Your advocate";

              return (
                <div
                  key={message._id}
                  className={`flex ${
                    isMember ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 sm:max-w-[75%] ${
                      isMember
                        ? "bg-[#0F2F2C] text-white"
                        : "border border-[#D9DFDB] bg-white text-[#14201E]"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
                      <p
                        className={`text-[12px] font-semibold ${
                          isMember ? "text-[#BFE0D6]" : "text-[#5E6B68]"
                        }`}
                      >
                        {isMember ? "You" : senderName}
                      </p>

                      <p
                        className={`text-[12px] ${
                          isMember ? "text-[#9FBDB6]" : "text-[#5E6B68]"
                        }`}
                      >
                        {formatDateTime(message.createdAt)}
                      </p>
                    </div>

                    <p className="whitespace-pre-wrap break-words text-[14px] leading-6">
                      {message.content}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
              <p className="text-[15px] font-semibold text-[#14201E]">
                No messages yet
              </p>

              <p className="mt-1 max-w-sm text-[14px] text-[#5E6B68]">
                Messages between you and your advocate will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Message composer */}

        <div className="border-t border-[#D9DFDB] bg-white px-6 py-5">
          {canMessage ? (
            <form onSubmit={handleSendMessage}>
              <label htmlFor="member-message" className="sr-only">
                Message to your advocate
              </label>

              <textarea
                id="member-message"
                value={messageInput}
                onChange={(event) => {
                  setMessageInput(event.target.value);
                  setMessageError("");
                }}
                maxLength={5000}
                rows={3}
                placeholder="Write a message to your advocate..."
                className="w-full resize-none rounded-lg border border-[#D9DFDB] bg-white px-3 py-2.5 text-[14px] text-[#14201E] placeholder:text-[#8A9693] focus:border-[#1F9E86] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/40"
              />

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] text-[#5E6B68]">
                  {messageInput.length}/5000 characters
                </p>

                <button
                  type="submit"
                  disabled={!messageInput.trim() || sendingMessage}
                  className={BTN_PRIMARY}
                >
                  {sendingMessage ? (
                    <LoaderCircle
                      size={16}
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send size={16} aria-hidden="true" />
                  )}

                  {sendingMessage ? "Sending..." : "Send message"}
                </button>
              </div>

              {messageError && (
                <div className="mt-3">
                  <Notice tone="error" message={messageError} />
                </div>
              )}
            </form>
          ) : (
            <div className="flex items-start gap-3">
              <Lock
                size={18}
                className="mt-0.5 shrink-0 text-[#8A9693]"
                aria-hidden="true"
              />

              <div>
                <p className="text-[15px] font-semibold text-[#14201E]">
                  Messaging unavailable
                </p>

                <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                  {!consultation.advocate
                    ? "An advocate has not yet been assigned to this consultation."
                    : "This conversation is currently closed. Please contact your consultation team if you need assistance."}
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* ==================================================
          FOOTER
      ================================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9DFDB] pt-5">
        <Link
          to="/member/consultations"
          className="inline-flex items-center gap-2 rounded text-[14px] font-semibold text-[#5E6B68] transition-colors hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All consultations
        </Link>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="inline-flex items-center gap-2 rounded text-[14px] font-semibold text-[#0F2F2C] transition-colors hover:text-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
        >
          Back to top
          <ChevronUp size={16} aria-hidden="true" />
        </button>
      </div>
    </Shell>
  );
}
