import { Link } from "react-router";
import { snapshot } from "../lib/freshness";
import { Releases } from "./Releases";
import { views, type View } from "../lib/releases";
import { useState, useEffect } from "react";
import { Download, ArrowUpRight, TrendingUp } from "lucide-react";
import annual from "../lib/economy.json";
import { syncView } from "../lib/routes";

const definitions = {
  inflation: [
    "Inflation",
    "Annual CPI inflation",
    "Annual percentage change in consumer prices. This series uses annual CPI averages, so it can differ from the December year-on-year reading.",
    "FP.CPI.TOTL.ZG",
  ],
  growth: [
    "GDP growth",
    "Real GDP growth",
    "Annual percentage change in real gross domestic product at constant prices.",
    "NY.GDP.MKTP.KD.ZG",
  ],
  exchange: [
    "Exchange rate",
    "Official exchange rate",
    "Average Ghana cedis per US dollar over the year. An increase means more cedis were needed to buy one US dollar.",
    "PA.NUS.FCRF",
  ],
  unemployment: [
    "Unemployment",
    "Unemployment rate",
    "ILO modelled estimate as a percentage of the labour force. Ghana Statistical Service survey estimates may differ.",
    "SL.UEM.TOTL.ZS",
  ],
  policy: [
    "Policy rate",
    "Year-end policy rate",
    "Policy rate announced at the final Bank of Ghana monetary policy meeting of each year. The line connects yearly observations and omits changes within each year.",
    "",
  ],
};
type Key = keyof typeof definitions;
const indicators = Object.keys(definitions) as Key[];
type Row = { year: number } & Partial<Record<Key, number>>;
const series: Row[] = annual.rows;
const periods = [5, 10, series.length];
const available = (key: Key) => series.filter((row) => row[key] !== undefined);
const displayDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const format = (key: Key, n: number) =>
  key === "exchange" ? "GH₵" + n.toFixed(2) : n.toFixed(2) + "%";
const origin = (key: Key) =>
  key === "policy"
    ? "https://www.bog.gov.gh/monetary-policy/policy-rate-trends/"
    : "https://data.worldbank.org/indicator/" +
      definitions[key][3] +
      "?locations=GH";
const provider = (key: Key) =>
  key === "policy" ? "Bank of Ghana" : "World Bank · WDI";

export function Economy() {
  const [view, change] = useState<View>(
    () =>
      views.find(
        (v) => v.id === new URLSearchParams(location.search).get("view"),
      )?.id ?? "annual",
  );
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const warnings = snapshot(clock).filter((row) => row.state !== "Checked");
  return (
    <div className="wrap economy">
      <small>GHANA • NATIONAL DATA</small>
      <div className="econTop">
        <h1>Economic trends</h1>
        <Link to="/data-status">Data status →</Link>
      </div>
      {warnings.length > 0 && (
        <p role="status">
          <b>Some figures may be outdated.</b>{" "}
          {warnings.map((r) => r.name).join(", ")}.{" "}
          <Link to="/data-status">Review checks →</Link>
        </p>
      )}
      <div
        className="periods releaseNav"
        role="group"
        aria-label="Economic data views"
      >
        {views.map((v) => (
          <button
            key={v.id}
            aria-pressed={view === v.id}
            onClick={() => change(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div hidden={view !== "annual"}>
        <Annual active={view === "annual"} />
      </div>
      {view !== "annual" && <Releases key={view} view={view} />}
    </div>
  );
}
function Annual({ active }: { active: boolean }) {
  const params = new URLSearchParams(location.search);
  const [key, select] = useState<Key>(
    () => indicators.find((k) => k === params.get("indicator")) ?? "inflation",
  );
  const [period, setPeriod] = useState(
    () =>
      periods.find((n) => n === Number(params.get("years"))) ?? series.length,
  );
  const rows = available(key).slice(-period);
  const [year, inspect] = useState(rows.at(-1)!.year);
  const check = key === "policy" ? undefined : annual.checks[key];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const first = rows[0],
    last = rows.at(-1)!;
  useEffect(() => {
    const p = new URLSearchParams({ indicator: key, years: String(period) });
    if (active) syncView("/economy", p.toString());
  }, [active, key, period]);
  const values = rows.map((r) => r[key]!);
  const max = Math.max(...values);
  const floor = Math.floor(Math.min(0, ...values));
  const step =
    [0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].find(
      (n) => n * 4 >= max - floor,
    ) ?? Math.ceil((max - floor) / 4);
  const x = (i: number) => 64 + (i * 760) / (rows.length - 1);
  const y = (v: number) => 240 - ((v - floor) * 54) / step;
  const point = rows.findIndex((r) => r.year === year);
  const selected = rows[point];
  function inspectPoint(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    inspect(
      rows[
        Math.max(
          0,
          Math.min(
            rows.length - 1,
            Math.round(
              ((((e.clientX - r.left) * 868) / r.width - 64) / 760) *
                (rows.length - 1),
            ),
          ),
        )
      ].year,
    );
  }
  const points = values.map((v, i) => x(i) + "," + y(v)).join(" ");
  const delta = last[key]! - rows.at(-2)![key]!;
  const peak = rows[values.indexOf(max)];
  const csv = [
    [
      "Year",
      "Inflation (%)",
      "Real GDP growth (%)",
      "Official exchange rate (GHS per USD annual average)",
      "Unemployment (% labour force ILO modelled)",
      "Policy rate (% year end)",
    ],
    ...rows.map((r) => [r.year, ...indicators.map((k) => r[k])]),
  ]
    .map((r) => r.join(","))
    .join("\r\n");
  return (
    <div>
      <div className="econTop">
        <div>
          <p>
            Annual observations · {series[0].year}–{series.at(-1)!.year}
          </p>
        </div>
        <a
          className="btn primary"
          download={`Ghana-economy-${first.year}-${last.year}.csv`}
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
        >
          <Download size={16} />
          Download all five · CSV
        </a>
      </div>
      <div className="series">
        {indicators.map((k) => {
          const card = available(k).slice(-period),
            latest = card.at(-1)!,
            v = card.map((r) => r[k]!),
            min = Math.min(...v),
            range = Math.max(...v) - min || 1;
          return (
            <button
              key={k}
              aria-pressed={key === k}
              onClick={() => {
                select(k);
                inspect(latest.year);
              }}
            >
              {definitions[k][0]}
              <strong>{format(k, latest[k]!)}</strong>
              <div>
                <span>
                  {latest.year}
                  {k === "exchange"
                    ? " / USD"
                    : k === "policy"
                      ? " end"
                      : k === "unemployment"
                        ? " · ILO"
                        : ""}
                </span>
                <svg viewBox="0 0 80 24" aria-hidden="true">
                  <polyline
                    points={v
                      .map((n, i) =>
                        [
                          2 + (i * 76) / (v.length - 1),
                          21 - (18 * (n - min)) / range,
                        ].join(","),
                      )
                      .join(" ")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </button>
          );
        })}
      </div>
      <div className="econBody">
        <section>
          <div className="econTop">
            <div>
              <h2>{definitions[key][1]}</h2>
              <p>
                {first.year}–{last.year} ·{" "}
                {key === "exchange" ? "GHS per USD" : "Percent"}
              </p>
            </div>
            <div className="periods">
              {periods.map((n) => (
                <button
                  key={n}
                  aria-pressed={period === n}
                  onClick={() => {
                    setPeriod(n);
                    inspect(last.year);
                  }}
                >
                  {n === series.length ? "All" : n + "Y"}
                </button>
              ))}
            </div>
          </div>
          <div className="chartRead" aria-live="polite">
            {year} · {format(key, selected[key]!)}
          </div>
          <svg
            className="trend"
            viewBox="0 0 868 282"
            role="img"
            aria-label={
              definitions[key][1] +
              ", " +
              first.year +
              " to " +
              last.year +
              ". Exact values in the table below."
            }
            onPointerDown={inspectPoint}
            onPointerMove={inspectPoint}
          >
            <defs>
              <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".2" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <line
                  x1="64"
                  x2="824"
                  y1={240 - i * 54}
                  y2={240 - i * 54}
                  stroke="var(--line)"
                  strokeDasharray="5 5"
                />
                <text textAnchor="end" x={54} y={246 - i * 54}>
                  {floor + i * step}
                </text>
              </g>
            ))}
            <polygon
              points={"64," + y(0) + " " + points + " 824," + y(0)}
              fill="url(#fade)"
            />
            <polyline
              points={points}
              stroke="currentColor"
              strokeWidth="3.5"
              fill="none"
              strokeLinejoin="round"
            />
            <line
              x1={x(point)}
              x2={x(point)}
              y1="24"
              y2="240"
              stroke="currentColor"
              strokeDasharray="4 4"
            />
            {rows.map((r, i) => (
              <g key={r.year}>
                <circle
                  cx={x(i)}
                  cy={y(r[key]!)}
                  r={i === point ? 7 : 4}
                  stroke="currentColor"
                  strokeWidth="3"
                  fill={i === point ? "currentColor" : "var(--surface)"}
                />
                {[0, 1, 2, 3, 4].some(
                  (tick) => Math.round((tick * (rows.length - 1)) / 4) === i,
                ) ? (
                  <text x={x(i)} y="273" textAnchor="middle">
                    {r.year}
                  </text>
                ) : null}
              </g>
            ))}
          </svg>
          <label>
            Inspect year{" "}
            <input
              type="range"
              min={first.year}
              max={last.year}
              value={year}
              onChange={(e) => inspect(+e.target.value)}
            />
          </label>
        </section>
        <section className="context">
          <h2>
            <TrendingUp size={18} /> Annual change
          </h2>
          <strong>
            {delta > 0 ? "+" : ""}
            {delta.toFixed(2)}{" "}
            <span>
              {key === "exchange" ? "GHS per USD" : "percentage points"}
            </span>
          </strong>
          <p>
            {format(key, rows.at(-2)![key]!)} in {last.year - 1} to{" "}
            {format(key, last[key]!)} in {last.year}.
          </p>
          <p>
            Highest in this period ·{" "}
            <b>
              {format(key, max)} in {peak.year}
            </b>
          </p>
          <hr />
          <p>{definitions[key][2]}</p>
          {check ? (
            <>
              <p>
                Last successful check · {displayDate(check.checked)}
                <br />
                World Bank database update · {displayDate(check.vintage)}
              </p>
              {now - Date.parse(check.checked) > 10 * 86400000 && (
                <p role="status">
                  <b>Check overdue.</b> Confirm this series with the World Bank.
                </p>
              )}
            </>
          ) : (
            <p>Year-end policy rates are reviewed manually.</p>
          )}
          <a href={origin(key)}>
            {provider(key)} <ArrowUpRight size={15} />
          </a>
        </section>
      </div>
      <details>
        <summary>
          Annual values and sources · {first.year}–{last.year}
        </summary>
        <p>
          The selected indicator sets the date range. A dash means unavailable
          and exports as a blank cell. The table rounds to two decimals. CSV
          files retain source precision.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Year</th>
                {indicators.map((k) => (
                  <th key={k}>
                    <a href={origin(k)}>{definitions[k][0]} ↗</a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  {indicators.map((k) => (
                    <td key={k}>
                      {r[k] === undefined ? "—" : format(k, r[k]!)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Source links are in the column headings. The first four series come
          from World Development Indicators. The final column uses Bank of Ghana
          policy decisions. World Bank checks run weekly.
        </p>
      </details>
    </div>
  );
}
