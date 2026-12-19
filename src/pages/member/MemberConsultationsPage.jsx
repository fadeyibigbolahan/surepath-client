import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  Search,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  UserRound,
  ChevronRight,
  ChevronDown,
  Clock3,
  CheckCircle2,
  PauseCircle,
  FileText,
} from "lucide-react";

import api from "../../services/api";

/**
 * Design tokens (shared with the member dashboard, layout and staff workspace)
 * ink     #0F2F2C  primary button, completed
 * teal    #1F9E86  in progress, completed stages
 * amber   #F2B84B  current stage, on hold
 * line    #D9DFDB  borders
 * muted   #5E6B68  secondary text
 * Type: Newsreader (titles and key figures), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const statusConfig = {
  draft: {
    label: "Draft",
    className: "bg-[#EEF1EF] text-[#5E6B68]",
    icon: FileText,
  },
  in_progress: {
    label: "In progress",
    className: "bg-[#E3F1EC] text-[#14594F]",
    icon: Clock3,
  },
  on_hold: {
    label: "On hold",
    className: "bg-[#FDF6E3] text-[#7A5A12]",
    icon: PauseCircle,
  },
  completed: {
    label: "Completed",
    className: "bg-[#E4EAE8] text-[#0F2F2C]",
    icon: CheckCircle2,
  },
};

const stageLabels = {
  consultation: "Consultation",
  discovery: "Discovery",
  verification: "Verification",
  completed: "Completed",
};

const STAGES = [
  { key: "consultation", label: "Consultation" },
  { key: "discovery", label: "Discovery" },
  { key: "verification", label: "Verification" },
  { key: "completed", label: "Completed" },
];

const inputClass =
  "block w-full rounded-lg border border-[#D9DFDB] bg-white py-2.5 text-[15px] text-[#14201E] " +
  "placeholder:text-[#8A9693] transition-colors hover:border-[#B5C0BC] " +
  "focus:border-[#0F2F2C] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/30";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#D9DFDB] bg-white px-3.5 py-2.5 text-[14px] font-medium text-[#3E4C49] " +
  "transition-colors hover:border-[#B5C0BC] hover:bg-[#F3F6F4] hover:text-[#0F2F2C] " +
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:cursor-not-allowed disabled:opacity-60";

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

function StatusBadge({ status }) {
  const config = statusConfig[status] || {
    label: status || "Unknown",
    className: "bg-[#EEF1EF] text-[#5E6B68]",
    icon: Clock3,
  };

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${config.className}`}
    >
      <Icon size={13} aria-hidden="true" />
      {config.label}
    </span>
  );
}

// The four stages every consultation moves through, with the current one
// highlighted (same tracker as the member dashboard).
function StageTracker({ stage }) {
  const current = STAGES.findIndex((item) => item.key === stage);

  return (
    <ol
      className="grid grid-cols-4"
      aria-label={`Consultation stage: ${stageLabels[stage] || "Not specified"}`}
    >
      {STAGES.map((item, index) => {
        const done = current > -1 && index < current;
        const active = index === current;
        const last = index === STAGES.length - 1;

        return (
          <li
            key={item.key}
            className="relative flex flex-col items-center"
            aria-current={active ? "step" : undefined}
          >
            {!last && (
              <span
                className={
                  "absolute left-1/2 top-[7px] h-0.5 w-full " +
                  (done ? "bg-[#1F9E86]" : "bg-[#D9DFDB]")
                }
                aria-hidden="true"
              />
            )}

            <span
              className={
                "relative z-10 h-4 w-4 rounded-full border-2 " +
                (active
                  ? "border-[#F2B84B] bg-[#F2B84B] shadow-[0_0_0_4px_rgba(242,184,75,0.22)]"
                  : done
                    ? "border-[#1F9E86] bg-[#1F9E86]"
                    : "border-[#D9DFDB] bg-white")
              }
              aria-hidden="true"
            />

            <span
              className={
                "mt-2 text-center text-[12px] leading-4 " +
                (active
                  ? "font-semibold text-[#14201E]"
                  : done
                    ? "font-medium text-[#3E4C49]"
                    : "text-[#8A9693]")
              }
            >
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ConsultationCard({ consultation }) {
  const advocate = consultation.advocate;
  const advocateName = advocate
    ? [advocate.firstName, advocate.lastName].filter(Boolean).join(" ")
    : "Not yet assigned";

  const canMessage = Boolean(consultation.conversation?.canMessage);

  return (
    <article className="px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="min-w-0 text-[17px] font-semibold text-[#14201E]">
          {consultation.title || "Member Consultation"}
        </h3>

        <StatusBadge status={consultation.status} />
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Assigned advocate</dt>
          <UserRound size={16} className="text-[#8A9693]" aria-hidden="true" />
          <dd
            className={
              advocate ? "font-medium text-[#14201E]" : "text-[#5E6B68]"
            }
          >
            {advocateName}
          </dd>
        </div>

        <div className="flex items-center gap-2">
          <dt className="sr-only">Last updated</dt>
          <CalendarDays
            size={16}
            className="text-[#8A9693]"
            aria-hidden="true"
          />
          <dd className="text-[#3E4C49]">
            Updated {formatDate(consultation.updatedAt)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 max-w-xl">
        <StageTracker stage={consultation.stage} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EDEA] pt-4">
        <p className="flex items-center gap-2 text-[13px] text-[#5E6B68]">
          <span
            className={
              "h-2 w-2 shrink-0 rounded-full " +
              (canMessage ? "bg-[#1F9E86]" : "bg-[#B5C0BC]")
            }
            aria-hidden="true"
          />
          {canMessage
            ? "Your advocate is available for messaging"
            : advocate
              ? "Messaging is currently unavailable"
              : "Awaiting advocate assignment"}
        </p>

        <Link
          to={`/member/consultations/${consultation.id}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F2F2C] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
        >
          View consultation
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function ConsultationSkeleton() {
  return (
    <div className="divide-y divide-[#E8EDEA]" aria-busy="true">
      {[1, 2, 3].map((item) => (
        <div key={item} className="space-y-4 px-6 py-5">
          <div className="flex items-center justify-between gap-6">
            <div className="h-4 w-56 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-[#EEF1EF] motion-reduce:animate-none" />
          </div>
          <div className="h-3.5 w-72 max-w-full animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
          <div className="h-10 w-full max-w-xl animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
        </div>
      ))}
      <span className="sr-only">Loading your consultations</span>
    </div>
  );
}

export default function MemberConsultationsPage() {
  const [consultations, setConsultations] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchConsultations = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/member-consultations");

      setConsultations(response.data.consultations || []);
      setSummary(response.data.summary || {});
    } catch (err) {
      console.error("Member consultations error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your consultations. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConsultations();
  }, [fetchConsultations]);

  const filteredConsultations = consultations.filter((consultation) => {
    const matchesSearch = [
      consultation.title,
      consultation.advocate?.firstName,
      consultation.advocate?.lastName,
      stageLabels[consultation.stage],
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || consultation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const retry = () => {
    setLoading(true);
    fetchConsultations();
  };

  const metrics = [
    {
      label: "Total consultations",
      value: summary.total ?? consultations.length,
    },
    {
      label: "In progress",
      value: summary.inProgress ?? 0,
      dot: "bg-[#1F9E86]",
    },
    { label: "On hold", value: summary.onHold ?? 0, dot: "bg-[#F2B84B]" },
    { label: "Completed", value: summary.completed ?? 0, dot: "bg-[#0F2F2C]" },
  ];

  return (
    <div
      className="space-y-6"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* Summary */}
      <section
        aria-label="Consultation summary"
        className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
      >
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {metrics.map((item, i) => (
            <div
              key={item.label}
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
                {item.dot && (
                  <span
                    className={`h-2 w-2 rounded-full ${item.dot}`}
                    aria-hidden="true"
                  />
                )}
                {item.label}
              </dt>
              <dd
                className="mt-2 text-[2.25rem] leading-none tracking-tight text-[#14201E]"
                style={serif}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Filters */}
      <section
        aria-label="Search and filter"
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <label htmlFor="consultation-search" className="sr-only">
            Search consultations or advocates
          </label>

          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9693]"
            aria-hidden="true"
          />

          <input
            id="consultation-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search consultations or advocates"
            className={inputClass + " pl-10 pr-3.5"}
          />
        </div>

        <div className="relative sm:w-52">
          <label htmlFor="consultation-status" className="sr-only">
            Filter by status
          </label>

          <select
            id="consultation-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass + " appearance-none pl-3.5 pr-10"}
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="in_progress">In progress</option>
            <option value="on_hold">On hold</option>
            <option value="completed">Completed</option>
          </select>

          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5E6B68]"
            aria-hidden="true"
          />
        </div>

        <button
          type="button"
          onClick={retry}
          disabled={loading}
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin motion-reduce:animate-none" : ""}
            aria-hidden="true"
          />
          {loading ? "Refreshing" : "Refresh"}
        </button>
      </section>

      {/* Consultation list */}
      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
          <div>
            <h2
              className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              Consultation records
            </h2>

            <p className="mt-0.5 text-[14px] text-[#5E6B68]">
              View and follow the progress of your PATH consultations.
            </p>
          </div>

          {!loading && !error && (
            <p
              className="shrink-0 rounded-full bg-[#EEF1EF] px-3 py-1 text-[13px] font-medium text-[#3E4C49]"
              aria-live="polite"
            >
              {filteredConsultations.length}{" "}
              {filteredConsultations.length === 1 ? "record" : "records"}
            </p>
          )}
        </div>

        {loading && consultations.length === 0 ? (
          <ConsultationSkeleton />
        ) : error ? (
          <div role="alert" className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle size={24} aria-hidden="true" />
            </div>

            <h3 className="mt-4 text-[15px] font-semibold text-[#14201E]">
              Unable to load consultations
            </h3>

            <p className="mt-1 text-[14px] text-[#5E6B68]">{error}</p>

            <button
              type="button"
              onClick={retry}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0F2F2C] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : filteredConsultations.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F1EC] text-[#0F2F2C]">
              <ClipboardList size={22} aria-hidden="true" />
            </div>

            <h3 className="mt-4 text-[15px] font-semibold text-[#14201E]">
              {consultations.length === 0
                ? "No consultations yet"
                : "No matching consultations"}
            </h3>

            <p className="mx-auto mt-1 max-w-md text-[14px] leading-6 text-[#5E6B68]">
              {consultations.length === 0
                ? "Your consultation records will appear here when your PATH advocate creates them."
                : "Try changing your search or status filter."}
            </p>

            {(search || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
                className="mt-4 rounded-md px-2 py-1 text-[14px] font-semibold text-[#0F2F2C] underline underline-offset-4 hover:text-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E8EDEA]">
            {filteredConsultations.map((consultation) => (
              <ConsultationCard
                key={consultation.id}
                consultation={consultation}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
