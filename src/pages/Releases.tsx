import policy from "../lib/policy.json";
import { useState, useEffect } from "react";
import { Download, ArrowUpRight } from "lucide-react";
import { syncView } from "../lib/routes";

import {
  checkDetails,
  releases,
  fxDate,
  fxChecked,
  fxExpiry,
  type View,
} from "../lib/releases";
export function Releases({ view }: { view: Exclude<View, "annual"> }) {
  const { title, columns, rows, sources, note } = releases[view];
  const mpc = view === "mpc";
  const fx = view === "fx";
  const [column, setColumn] = useState(0);
  const available = (col: number) => rows.filter((row) => row.length > col + 1);
  const chart = available(column).slice(-6);
  const [index, select] = useState(chart.length - 1);
  const macro = view === "cpi" || view === "gdp" ? checkDetails(view) : null;
  const [today, setToday] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setToday(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => syncView("/economy", "view=" + view), [view]);
  const values = chart.map(([, ...nums]) => nums[column]);
  const peak = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const scale = 66 / (peak - low || 1);
  const delta = values[index] - values[index - 1];
  const format = (v: number) =>
    fx ? v.toFixed(4) : v.toFixed(mpc ? 2 : 1) + "%";
  const headers = [
    fx ? "Pair" : mpc ? "Meeting end" : "Period",
    ...columns.map((c) => c + (fx ? " (GHS)" : " (%)")),
  ];
  const csv = [
    [...(fx ? ["Date"] : []), ...headers],
    ...rows.map(([label, ...nums]) => [
      ...(fx ? [fxDate] : []),
      label,
      ...columns.map((_, i) => nums[i]?.toFixed(fx ? 4 : mpc ? 2 : 1) ?? ""),
    ]),
  ]
    .map((row) => row.join(","))
    .join("\r\n");
  const dates = fx ? fxDate : rows[0][0] + " – " + rows.at(-1)![0];
  return (
    <>
      <div className="econTop">
        <div>
          <h2>{title}</h2>
          {fx ? (
            <FxStatus />
          ) : macro ? (
            <>
              <p>
                {dates} · {view === "cpi" ? "Headline CPI" : "Quarterly GDP"}
              </p>
              <p>Last successful check · {macro.checked} GMT</p>
              {today >= macro.expiry && (
                <p role="status">
                  <b>Figures may be outdated.</b> Check the GSS release.
                </p>
              )}
              {view === "cpi" && (
                <p>
                  Food and non-food · Through {available(1).at(-1)![0]} · Manual
                  updates
                </p>
              )}
            </>
          ) : (
            <PolicyStatus today={today} />
          )}
        </div>
        <a
          className="btn primary"
          download={"Ghana-" + view + "-" + dates.replaceAll(" ", "-") + ".csv"}
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
        >
          <Download size={16} />
          Download CSV
        </a>
      </div>
      <div className="econBody">
        <section>
          {fx ? (
            <h2>Mid rates · GHS</h2>
          ) : columns.length > 1 ? (
            <div
              className="periods"
              role="group"
              aria-label="Inflation category"
            >
              {columns.map((c, i) => (
                <button
                  key={c}
                  aria-pressed={column === i}
                  onClick={() => {
                    setColumn(i);
                    select(Math.min(6, available(i).length) - 1);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <h2>
              {view === "gdp" ? "Year-on-year change" : "Rate by meeting"}
            </h2>
          )}
          {fx ? (
            <div className="fxList">
              {rows.map(([pair, , , mid]) => (
                <div key={pair}>
                  {pair}
                  <strong>{format(mid)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <>
              <p className="chartRead">
                {columns[column]} · {chart[index][0]} · {format(values[index])}
              </p>
              <div
                className="releaseBars"
                role="group"
                aria-label={columns[column] + " by period"}
              >
                {chart.map(([date], i) => (
                  <button
                    key={date}
                    aria-pressed={index === i}
                    aria-label={date + " " + format(values[i])}
                    onClick={() => select(i)}
                  >
                    <span
                      style={{
                        position: "absolute",
                        bottom:
                          18 +
                          Math.max(values[i], 0) * scale -
                          low * scale +
                          "%",
                      }}
                    >
                      {format(values[i])}
                    </span>
                    <i
                      style={{
                        position: "absolute",
                        bottom:
                          16 + (Math.min(values[i], 0) - low) * scale + "%",
                        height: Math.abs(values[i]) * scale + "%",
                        borderRadius: values[i] < 0 ? "0 0 5px 5px" : undefined,
                      }}
                    />
                    {date.split(" ")[mpc ? 1 : 0]}
                    {chart[0][0].slice(-4) !== chart.at(-1)![0].slice(-4)
                      ? " ’" + date.slice(-2)
                      : ""}
                  </button>
                ))}
              </div>
              <p aria-live="polite">
                {index === 0
                  ? "First observation in this series."
                  : delta === 0
                    ? "Unchanged from " + chart[index - 1][0] + "."
                    : (delta > 0 ? "Up " : "Down ") +
                      Math.abs(delta).toFixed(mpc ? 2 : 1) +
                      " percentage " +
                      (Math.abs(delta) === 1 ? "point" : "points") +
                      " from " +
                      chart[index - 1][0] +
                      "."}
              </p>
            </>
          )}
        </section>
        <section className="context">
          <h2>Reading the figures</h2>
          <p>{note}</p>
          <hr />
          {sources.map(([name, url]) => (
            <a
              className="releaseSource"
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {name}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </section>
      </div>
      <section>
        <h2>{fx ? "All rates · " + fxDate : "Values by period"}</h2>
        {view === "cpi" && (
          <p>
            A dash indicates an unavailable value. The CSV leaves that cell
            blank.
          </p>
        )}
        <div style={{ overflowX: "auto" }}>
          <table className="releaseTable" aria-label={title}>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([date, ...nums]) => (
                <tr key={date}>
                  <th scope="row">{date}</th>
                  {columns
                    .map((_, i) => nums[i])
                    .map((v, i) => (
                      <td key={i}>{v === undefined ? "—" : format(v)}</td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function FxStatus() {
  const [old, setOld] = useState(() => Date.now() >= fxExpiry);
  useEffect(() => {
    const timer = window.setInterval(
      () => setOld(Date.now() >= fxExpiry),
      60000,
    );
    return () => window.clearInterval(timer);
  }, []);
  return (
    <>
      <p>
        Trading date · <b>{fxDate}</b>
      </p>
      <p>Last successful check · {fxChecked}</p>
      {old && (
        <p role="status">
          <b>Rates may be outdated.</b> Check the Bank of Ghana before using
          these figures.
        </p>
      )}
    </>
  );
}

function PolicyStatus({ today }: { today: number }) {
  const latest = policy.history.at(-1)!;
  const checked = new Date(policy.checked);
  const old = today - checked.getTime() > 4 * 86400000;
  const delayed = policy.tableThrough < latest.meeting;
  return (
    <>
      <p className="chartRead">
        Bank of Ghana · {policy.current.toFixed(2)}% at last check
      </p>
      <p>
        Last successful check ·{" "}
        {checked.toLocaleString("en-GB", {
          timeZone: "UTC",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}{" "}
        GMT
      </p>
      {old && (
        <p role="status">
          <b>Rate may be outdated.</b> Check the Bank of Ghana before using this
          figure.
        </p>
      )}
      {policy.current !== latest.rate ? (
        <p role="status">
          The published rate differs from the last dated decision. The chart and
          CSV show confirmed meetings only.
        </p>
      ) : delayed ? (
        <p>
          The Bank’s table ends at meeting {policy.tableThrough}. The November
          2026 statement confirms meeting 133.
        </p>
      ) : null}
    </>
  );
}
