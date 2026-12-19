import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConsultationCases } from "../services/api";

/**
 * Design tokens (shared with the dashboard, sidebar, topbar and login pages)
 * ink      #0F2F2C  primary text accents, completed
 * teal     #1F9E86  in progress
 * amber    #F2B84B  on hold, focus accent
 * line     #D9DFDB  borders
 * muted    #5E6B68  secondary text
 * Type: Newsreader (section title), Figtree (interface)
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

export default function ConsultationsPage() {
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
            err.response?.data?.message || "Unable to load consultation cases.",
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

      <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
          <div>
            <h2
              className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
              style={serif}
            >
              All consultations
            </h2>
            <p className="mt-0.5 text-[14px] text-[#5E6B68]">
              Open a case to continue discovery, verification, and review.
            </p>
          </div>

          {!loading && cases.length > 0 && (
            <p className="rounded-full bg-[#EEF1EF] px-3 py-1 text-[13px] font-medium text-[#3E4C49]">
              {cases.length} {cases.length === 1 ? "case" : "cases"}
            </p>
          )}
        </div>

        {loading ? (
          <div className="divide-y divide-[#E8EDEA]" aria-busy="true">
            {[0, 1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="flex items-center justify-between gap-6 px-6 py-4"
              >
                <div className="h-3.5 w-48 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
                <div className="hidden h-3.5 w-32 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none sm:block" />
                <div className="h-6 w-24 animate-pulse rounded-full bg-[#EEF1EF] motion-reduce:animate-none" />
              </div>
            ))}
            <span className="sr-only">Loading consultation cases</span>
          </div>
        ) : cases.length === 0 && !error ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-[#14201E]">
              No consultation cases yet
            </p>
            <p className="mt-1 text-[14px] text-[#5E6B68]">
              Cases will appear here as soon as they are created.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <caption className="sr-only">Consultation cases</caption>

              <thead>
                <tr className="border-b border-[#D9DFDB] bg-[#F7F9F8] text-[13px] text-[#5E6B68]">
                  <th scope="col" className="px-6 py-3 font-medium">
                    Consultation
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Member
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Stage
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    SOA
                  </th>
                  <th scope="col" className="px-6 py-3 text-right font-medium">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8EDEA]">
                {cases.map((item) => {
                  const style =
                    STATUS_STYLES[item.status] || DEFAULT_STATUS_STYLE;

                  return (
                    <tr
                      key={item._id}
                      className="transition-colors hover:bg-[#F7F9F8]"
                    >
                      <td className="px-6 py-4 font-medium text-[#14201E]">
                        {item.title || "Member Consultation"}
                      </td>

                      <td className="px-4 py-4 text-[#3E4C49]">
                        {getMemberName(item.member)}
                      </td>

                      <td className="px-4 py-4">
                        <Label value={item.stage} />
                      </td>

                      <td className="px-4 py-4">
                        {item.status ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${style.pill}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                              aria-hidden="true"
                            />
                            {formatLabel(item.status)}
                          </span>
                        ) : (
                          <Label value={item.status} />
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <Label value={item.soaStatus} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/consultations/${item._id}`}
                          className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-semibold text-[#0F2F2C] underline-offset-4 hover:text-[#1B4A45] hover:underline focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40"
                        >
                          Open case
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m9 6 6 6-6 6" />
                          </svg>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Label({ value }) {
  return value ? (
    <span className="capitalize text-[#3E4C49]">{formatLabel(value)}</span>
  ) : (
    <span className="text-[#8A9693]">Not set</span>
  );
}

function getMemberName(member) {
  if (!member) return "Member";

  const name = `${member.firstName || ""} ${member.lastName || ""}`.trim();

  return name || member.email || "Member";
}

function formatLabel(value) {
  return value ? value.replaceAll("_", " ") : "Not set";
}
