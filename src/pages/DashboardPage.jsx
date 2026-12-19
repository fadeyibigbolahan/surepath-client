import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConsultationCases } from "../services/api";

/**
 * Design tokens (shared with the sidebar, topbar and login pages)
 * ink      #0F2F2C  primary button, completed
 * teal     #1F9E86  in progress
 * amber    #F2B84B  on hold
 * line     #D9DFDB  borders
 * muted    #5E6B68  secondary text
 * Type: Newsreader (section titles and key figures), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const STATUS_STYLES = {
  in_progress: { pill: "bg-[#E3F1EC] text-[#14594F]", dot: "bg-[#1F9E86]" },
  on_hold: { pill: "bg-[#FDF6E3] text-[#7A5A12]", dot: "bg-[#F2B84B]" },
  completed: { pill: "bg-[#E4EAE8] text-[#0F2F2C]", dot: "bg-[#0F2F2C]" },
};

const DEFAULT_STATUS_STYLE = {
  pill: "bg-[#EEF1EF] text-[#5E6B68]",
  dot: "bg-[#8A9693]",
};

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

export default function DashboardPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getConsultationCases()
      .then((result) => {
        if (active) setCases(result.data || []);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load dashboard data.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const inProgress = cases.filter(
    (item) => item.status === "in_progress",
  ).length;

  const completed = cases.filter((item) => item.status === "completed").length;

  const onHold = cases.filter((item) => item.status === "on_hold").length;

  const other = Math.max(cases.length - inProgress - onHold - completed, 0);

  const metrics = [
    { label: "Total consultations", value: cases.length },
    { label: "In progress", value: inProgress, dot: "bg-[#1F9E86]" },
    { label: "On hold", value: onHold, dot: "bg-[#F2B84B]" },
    { label: "Completed", value: completed, dot: "bg-[#0F2F2C]" },
  ];

  const segments = [
    { label: "In progress", value: inProgress, color: "bg-[#1F9E86]" },
    { label: "On hold", value: onHold, color: "bg-[#F2B84B]" },
    { label: "Completed", value: completed, color: "bg-[#0F2F2C]" },
    { label: "Other", value: other, color: "bg-[#D9DFDB]" },
  ];

  return (
    <div
      className="space-y-6"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {error && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] leading-5 text-red-800"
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

      {/* Metrics */}
      <section
        aria-label="Consultation summary"
        className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
      >
        <dl className="grid grid-cols-2 divide-[#D9DFDB] lg:grid-cols-4 lg:divide-x">
          {metrics.map((metric, i) => (
            <div
              key={metric.label}
              className={
                "px-6 py-5 " +
                // grid dividers for the 2-column mobile layout
                (i % 2 === 1
                  ? "border-l border-[#D9DFDB] lg:border-l-0 "
                  : "") +
                (i > 1 ? "border-t border-[#D9DFDB] lg:border-t-0" : "")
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

        {!loading && cases.length > 0 && (
          <div
            className="flex h-1.5 w-full bg-[#EEF1EF]"
            role="img"
            aria-label={`Status breakdown: ${inProgress} in progress, ${onHold} on hold, ${completed} completed${
              other ? `, ${other} other` : ""
            }`}
          >
            {segments.map(
              (segment) =>
                segment.value > 0 && (
                  <span
                    key={segment.label}
                    className={segment.color}
                    style={{
                      width: `${(segment.value / cases.length) * 100}%`,
                    }}
                  />
                ),
            )}
          </div>
        )}
      </section>

      {/* Recent consultations */}
      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
          <div>
            <h2
              className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              Recent consultations
            </h2>
            <p className="mt-0.5 text-[14px] text-[#5E6B68]">
              The latest cases in PATH.
            </p>
          </div>

          <Link
            to="/consultations"
            className="rounded-lg bg-[#0F2F2C] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
          >
            View all consultations
          </Link>
        </div>

        <div className="divide-y divide-[#E8EDEA]">
          {loading ? (
            <div className="divide-y divide-[#E8EDEA]" aria-busy="true">
              {[0, 1, 2].map((n) => (
                <div
                  key={n}
                  className="flex items-center justify-between gap-3 px-6 py-4"
                >
                  <div className="space-y-2">
                    <div className="h-3.5 w-48 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
                    <div className="h-3 w-32 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
                  </div>
                  <div className="h-6 w-24 animate-pulse rounded-full bg-[#EEF1EF] motion-reduce:animate-none" />
                </div>
              ))}
              <span className="sr-only">Loading consultations</span>
            </div>
          ) : cases.length === 0 && !error ? (
            <div className="px-6 py-14 text-center">
              <p className="text-[15px] font-semibold text-[#14201E]">
                No consultations yet
              </p>
              <p className="mt-1 text-[14px] text-[#5E6B68]">
                New consultations will appear here as they are created.
              </p>
            </div>
          ) : (
            cases.slice(0, 5).map((item) => {
              const status = item.status || "draft";
              const style = STATUS_STYLES[status] || DEFAULT_STATUS_STYLE;

              return (
                <Link
                  key={item._id}
                  to={`/consultations/${item._id}`}
                  className="group flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-[#F7F9F8] focus:outline-none focus-visible:bg-[#F7F9F8] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F2B84B]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#14201E]">
                      {item.title || "Member Consultation"}
                    </p>
                    <p className="mt-0.5 truncate text-[14px] text-[#5E6B68]">
                      {getMemberName(item.member)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${style.pill}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                        aria-hidden="true"
                      />
                      {status.replaceAll("_", " ")}
                    </span>

                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 text-[#B5C0BC] transition-colors group-hover:text-[#0F2F2C]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

function getMemberName(member) {
  if (!member) return "Member";

  const name = `${member.firstName || ""} ${member.lastName || ""}`.trim();

  return name || member.email || "Member";
}
