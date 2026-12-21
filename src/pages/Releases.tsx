import { useState, useEffect } from "react";
import { Download, ArrowUpRight } from "lucide-react";
import { syncView } from "../lib/routes";

import {
  releases,
  fxDate,
  fxChecked,
  fxExpiry,
  type View,
} from "../lib/releases";
export function Releases({ view }: { view: Exclude<View, "annual"> }) {
  const { title, columns, rows, sources, note } = releases[view];
  const fx = view === "fx";
  const [column, setColumn] = useState(0);
  const [index, select] = useState(rows.length - 1);
  useEffect(() => syncView("/economy", "view=" + view), [view]);
  const values = rows.map(([, ...nums]) => nums[column]);
  const peak = Math.max(...values);
  const delta = values[index] - values[index - 1];
  const format = (v: number) => (fx ? v.toFixed(4) : v.toFixed(1) + "%");
  const headers = [
    fx ? "Pair" : "Period",
    ...columns.map((c) => c + (fx ? " (GHS)" : " (%)")),
  ];
  const csv = [
    [...(fx ? ["Date"] : []), ...headers],
    ...rows.map(([label, ...nums]) => [
      ...(fx ? [fxDate] : []),
      label,
      ...nums.map((n) => n.toFixed(fx ? 4 : 1)),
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
          {fx ? <FxStatus /> : <p>{dates} · Manual snapshot</p>}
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
                  onClick={() => setColumn(i)}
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
                {columns[column]} · {rows[index][0]} · {format(values[index])}
              </p>
              <div
                className="releaseBars"
                role="group"
                aria-label={columns[column] + " by period"}
              >
                {rows.map(([date], i) => (
                  <button
                    key={date}
                    aria-pressed={index === i}
                    aria-label={date + " " + format(values[i])}
                    onClick={() => select(i)}
                  >
                    <span>{format(values[i])}</span>
                    <i style={{ height: (values[i] / peak) * 68 + "%" }} />
                    {date.split(" ")[0]}
                  </button>
                ))}
              </div>
              <p aria-live="polite">
                {index === 0
                  ? "First observation in this series."
                  : delta === 0
                    ? "Unchanged from " + rows[index - 1][0] + "."
                    : (delta > 0 ? "Up " : "Down ") +
                      Math.abs(delta).toFixed(1) +
                      " percentage " +
                      (Math.abs(delta) === 1 ? "point" : "points") +
                      " from " +
                      rows[index - 1][0] +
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
                  {nums.map((v, i) => (
                    <td key={i}>{format(v)}</td>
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
