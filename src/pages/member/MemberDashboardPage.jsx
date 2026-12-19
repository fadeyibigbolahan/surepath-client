import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  AlertCircle,
  ShieldCheck,
  FileCheck2,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

/**
 * Design tokens (shared with the member layout and staff workspace)
 * ink     #0F2F2C  primary button, completed
 * teal    #1F9E86  in progress, completed stages
 * amber   #F2B84B  current stage, action required
 * line    #D9DFDB  borders
 * muted   #5E6B68  secondary text
 * Type: Newsreader (titles and key figures), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const STAGES = [
  { key: "consultation", label: "Consultation" },
  { key: "discovery", label: "Discovery" },
  { key: "verification", label: "Verification" },
  { key: "completed", label: "Completed" },
];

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

const getStageLabel = (stage) => {
  const labels = {
    consultation: "Consultation",
    discovery: "Discovery",
    verification: "Verification",
    completed: "Completed",
  };

  return labels[stage] || "Not specified";
};

const getStatusStyle = (status) => {
  const styles = {
    draft: { pill: "bg-[#EEF1EF] text-[#5E6B68]", dot: "bg-[#8A9693]" },
    in_progress: { pill: "bg-[#E3F1EC] text-[#14594F]", dot: "bg-[#1F9E86]" },
    on_hold: { pill: "bg-[#FDF6E3] text-[#7A5A12]", dot: "bg-[#F2B84B]" },
    completed: { pill: "bg-[#E4EAE8] text-[#0F2F2C]", dot: "bg-[#0F2F2C]" },
    ready: { pill: "bg-[#E3F1EC] text-[#14594F]", dot: "bg-[#1F9E86]" },
    blocked: { pill: "bg-[#FDF6E3] text-[#7A5A12]", dot: "bg-[#F2B84B]" },
  };

  return styles[status] || styles.draft;
};

function StatusPill({ status, children }) {
  const style = getStatusStyle(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${style.pill}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

// The four stages every consultation moves through, with the current one
// highlighted. This is the one place the "path" idea appears on the page.
function StageTracker({ stage }) {
  const current = STAGES.findIndex((item) => item.key === stage);

  return (
    <ol
      className="grid grid-cols-4"
      aria-label={`Consultation stage: ${getStageLabel(stage)}`}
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

function ProgressBar({ value }) {
  const percentage = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1EF]"
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-[#1F9E86] transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

function DashboardSkeleton() {
  const pulse =
    "animate-pulse rounded-xl bg-[#EEF1EF] motion-reduce:animate-none";

  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-3">
        <div className={`${pulse} h-8 w-72`} />
        <div className={`${pulse} h-4 w-96 max-w-full`} />
      </div>

      <div className={`${pulse} h-24`} />

      <div className={`${pulse} h-40`} />

      <div className={`${pulse} h-72`} />

      <span className="sr-only">Loading your dashboard</span>
    </div>
  );
}

export default function MemberDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setError("");

      const response = await api.get("/member-dashboard");

      setDashboard(response.data?.data || response.data);
    } catch (err) {
      console.error("Member dashboard error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your dashboard. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fontStyle = {
    fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif",
  };

  if (loading) {
    return (
      <div style={fontStyle}>
        <style>{FONT_IMPORT}</style>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div style={fontStyle}>
        <style>{FONT_IMPORT}</style>

        <div
          role="alert"
          className="mx-auto max-w-lg rounded-xl border border-[#D9DFDB] bg-white px-6 py-12 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={24} aria-hidden="true" />
          </div>

          <h2
            className="mt-4 text-[1.25rem] tracking-tight text-[#14201E]"
            style={serif}
          >
            Unable to load your dashboard
          </h2>

          <p className="mt-1 text-[14px] text-[#5E6B68]">{error}</p>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchDashboard();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F2F2C] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const summary = dashboard?.summary || {};
  const consultations = dashboard?.consultations || [];
  const recentActivity = dashboard?.recentActivity || [];

  const actionRequired = Number(summary.actionRequired) || 0;
  const verified = Number(summary.verifiedItems) || 0;
  const pending = Number(summary.pendingVerification) || 0;
  const verificationTotal = verified + pending;

  const metrics = [
    { label: "Total consultations", value: summary.totalConsultations },
    { label: "In progress", value: summary.inProgress, dot: "bg-[#1F9E86]" },
    { label: "Completed", value: summary.completed, dot: "bg-[#0F2F2C]" },
    {
      label: "Action required",
      value: summary.actionRequired,
      dot: "bg-[#F2B84B]",
    },
  ];

  return (
    <div className="space-y-6" style={fontStyle}>
      <style>{FONT_IMPORT}</style>

      {/* Welcome */}
      <section>
        <h2
          className="text-[1.75rem] leading-tight tracking-tight text-[#14201E] sm:text-[2rem]"
          style={serif}
        >
          Welcome to your PATH portal
        </h2>

        <p className="mt-2 max-w-2xl text-[15px] leading-6 text-[#5E6B68]">
          Follow your consultation journey, review your progress, and stay
          connected with your PATH advocate.
        </p>
      </section>

      {/* Action required */}
      {actionRequired > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0D9A6] bg-[#FDF6E3] px-4 py-3 text-[14px] text-[#7A5A12]"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              {actionRequired === 1
                ? "1 item needs your follow-up."
                : `${actionRequired} items need your follow-up.`}
            </span>
          </div>

          <Link
            to="/member/consultations"
            className="rounded-md px-1 py-0.5 font-semibold underline underline-offset-4 hover:text-[#5E430B] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
          >
            Review consultations
          </Link>
        </div>
      )}

      {/* Summary */}
      <section
        aria-label="Your overview"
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
                {metric.value ?? 0}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Progress */}
      <section
        aria-label="Your progress"
        className="grid overflow-hidden rounded-xl border border-[#D9DFDB] bg-white md:grid-cols-2 md:divide-x md:divide-[#D9DFDB]"
      >
        <div className="px-6 py-5">
          <div className="flex items-center gap-2.5">
            <FileCheck2
              size={18}
              className="text-[#1F9E86]"
              aria-hidden="true"
            />
            <h2 className="text-[15px] font-semibold text-[#14201E]">
              Discovery progress
            </h2>
          </div>

          <p
            className="mt-4 text-[2.25rem] leading-none tracking-tight text-[#14201E]"
            style={serif}
          >
            {summary.discoveryComplete ?? 0}
          </p>

          <p className="mt-2 text-[14px] text-[#5E6B68]">
            Consultations with required discovery completed.
          </p>
        </div>

        <div className="border-t border-[#D9DFDB] px-6 py-5 md:border-t-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              size={18}
              className="text-[#1F9E86]"
              aria-hidden="true"
            />
            <h2 className="text-[15px] font-semibold text-[#14201E]">
              Verification
            </h2>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4">
            <p
              className="text-[2.25rem] leading-none tracking-tight text-[#14201E]"
              style={serif}
            >
              {verified}
              <span className="ml-2 text-[14px] font-normal text-[#5E6B68]">
                verified
              </span>
            </p>

            <p className="text-[14px] text-[#5E6B68]">
              <span className="font-semibold text-[#14201E]">{pending}</span>{" "}
              pending
            </p>
          </div>

          {verificationTotal > 0 && (
            <div className="mt-4">
              <ProgressBar value={(verified / verificationTotal) * 100} />
            </div>
          )}
        </div>
      </section>

      {/* Consultations */}
      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="border-b border-[#D9DFDB] px-6 py-5">
          <h2
            className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
            style={serif}
          >
            Your consultations
          </h2>

          <p className="mt-0.5 text-[14px] text-[#5E6B68]">
            Track the status of your consultation cases.
          </p>
        </div>

        {consultations.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F1EC] text-[#0F2F2C]">
              <ClipboardList size={22} aria-hidden="true" />
            </div>

            <h3 className="mt-4 text-[15px] font-semibold text-[#14201E]">
              No consultations yet
            </h3>

            <p className="mx-auto mt-1 max-w-sm text-[14px] text-[#5E6B68]">
              Your consultation records will appear here once your PATH advocate
              creates them.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8EDEA]">
            {consultations.map((consultation) => (
              <article key={consultation.id} className="px-6 py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-semibold text-[#14201E]">
                      {consultation.title || "Member Consultation"}
                    </h3>

                    <p className="mt-0.5 text-[13px] text-[#5E6B68]">
                      Updated {formatDate(consultation.updatedAt)}
                      {consultation.advocate && (
                        <>
                          {" "}
                          with{" "}
                          <span className="font-medium text-[#3E4C49]">
                            {consultation.advocate.firstName}{" "}
                            {consultation.advocate.lastName}
                          </span>
                        </>
                      )}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusPill status={consultation.status}>
                        {(consultation.status || "unknown").replaceAll(
                          "_",
                          " ",
                        )}
                      </StatusPill>

                      {consultation.decisionReadiness && (
                        <StatusPill status={consultation.decisionReadiness}>
                          {consultation.decisionReadiness === "ready"
                            ? "Ready for next stage"
                            : "Progress underway"}
                        </StatusPill>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    <div className="text-right">
                      <p className="text-[12px] text-[#5E6B68]">Verification</p>

                      <p className="mt-0.5 text-[15px] font-semibold text-[#14201E]">
                        {consultation.verification?.verified ?? 0}/
                        {consultation.verification?.total ?? 0}
                      </p>
                    </div>

                    <Link
                      to={`/member/consultations/${consultation.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9DFDB] bg-white px-3.5 py-2 text-[14px] font-medium text-[#3E4C49] transition-colors hover:border-[#B5C0BC] hover:bg-[#F3F6F4] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40"
                    >
                      View
                      <span className="sr-only">
                        {" "}
                        {consultation.title || "consultation"}
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="mt-5 max-w-xl">
                  <StageTracker stage={consultation.stage} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent activity */}
      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="border-b border-[#D9DFDB] px-6 py-5">
          <h2
            className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
            style={serif}
          >
            Recent activity
          </h2>

          <p className="mt-0.5 text-[14px] text-[#5E6B68]">
            Recently updated consultation records.
          </p>
        </div>

        {recentActivity.length === 0 ? (
          <p className="px-6 py-8 text-[14px] text-[#5E6B68]">
            No recent activity to display.
          </p>
        ) : (
          <ul className="divide-y divide-[#E8EDEA]">
            {recentActivity.map((activity) => (
              <li
                key={activity.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-3.5"
              >
                <p className="min-w-0 text-[14px] font-medium text-[#14201E]">
                  {activity.title || "Consultation updated"}
                </p>

                <p className="shrink-0 text-[13px] text-[#5E6B68]">
                  {formatDate(activity.updatedAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
