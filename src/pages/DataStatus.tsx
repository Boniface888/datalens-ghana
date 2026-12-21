import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight, CheckCircle2, Clock, TriangleAlert } from "lucide-react";
import { snapshot, workflows } from "../lib/freshness";
import policy from "../lib/policy.json";
import "./dataStatus.css";

function periodLabel(period: string) {
  if (/^\d{4}-Q/.test(period)) return period.split("-").reverse().join(" ");
  if (/^\d{4}-\d{2}$/.test(period))
    return new Date(period + "-01").toLocaleString("en-GB", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    });
  if (/^\d{4}-\d{2}-\d{2}/.test(period))
    return (
      new Date(period.slice(0, 10)).toLocaleString("en-GB", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        year: "numeric",
      }) + period.slice(10)
    );
  return period;
}
function stamp(date: string) {
  return Number.isFinite(Date.parse(date))
    ? new Date(date).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      })
    : "Unknown";
}
export default function DataStatus() {
  const [now, setTime] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTime(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const rows = snapshot(now);
  const issues = rows.filter((r) => r.state !== "Checked").length;
  const [only, setOnly] = useState(false);
  const groups = Object.entries(workflows);
  const last = policy.history.at(-1)!;
  return (
    <div className="wrap health">
      <small>DATALENS GHANA</small>
      <h1>Data status</h1>
      <p>
        See when each source was checked and which period its figures cover. All
        times are GMT.
      </p>
      <div className="healthTop">
        <h2 aria-live="polite">
          {rows.length - issues} of {rows.length} checks up to date
        </h2>
        <div className="periods">
          <button aria-pressed={!only} onClick={() => setOnly(false)}>
            All datasets
          </button>
          <button aria-pressed={only} onClick={() => setOnly(true)}>
            Needs attention · {issues}
          </button>
        </div>
      </div>
      {only && !issues && <p role="status">No checks need attention.</p>}
      {groups.map(([key, group]) => {
        const list = rows.filter(
          (r) => r.group === key && (!only || r.state !== "Checked"),
        );
        if (!list.length) return null;
        return (
          <section key={key}>
            <div className="healthHead">
              <h2>{group.title}</h2>
              <span>
                <Clock size={14} />
                {group.time}
              </span>
            </div>
            {list.map((r) => {
              const ok = r.state === "Checked",
                review = r.state === "Review period";
              const Icon = ok ? CheckCircle2 : TriangleAlert;
              return (
                <div className="healthRow" key={r.name}>
                  <Link to={r.url}>
                    {r.name}
                    <ArrowUpRight size={15} />
                  </Link>
                  <div>
                    <small>Reporting period</small>
                    {periodLabel(r.period)}
                  </div>
                  <div>
                    <small>Last successful check</small>
                    {stamp(r.checked)}
                  </div>
                  <span
                    className="healthBadge"
                    data-state={ok ? "ok" : review ? "review" : "late"}
                  >
                    <Icon size={15} />
                    {r.state}
                  </span>
                </div>
              );
            })}
            {key === "policy" &&
              (last.rate !== policy.current ||
                policy.tableThrough < last.meeting) && (
                <p className="historyNote">
                  {last.rate !== policy.current
                    ? "The published rate differs from the last dated decision."
                    : "The Bank’s table ends at meeting " +
                      policy.tableThrough +
                      ". Its November 2026 statement confirms meeting 133."}
                </p>
              )}
          </section>
        );
      })}
      <details>
        <summary>How we assess freshness</summary>
        <p>
          Checks are due by 21:00 GMT on the scheduled day. An overdue check
          means this copy of the site has no successful check for that day. The
          last verified figures remain available.
        </p>
        <p>
          Review period flags a trading date at least five days old, a CPI month
          at least three months behind, a GDP quarter seven months from its
          start, a policy meeting at least 100 days old or an annual observation
          three calendar years behind. A delayed publication can trigger a
          review even after a successful check.
        </p>
        <p>
          These timestamps come from the data in this site build. See{" "}
          <a href="https://github.com/Boniface888/datalens-ghana/actions">
            GitHub Actions
          </a>{" "}
          for live run results. Food and non-food inflation and year-end policy
          rates are manually reviewed. The 2021 census is a historical snapshot.
        </p>
      </details>
    </div>
  );
}
