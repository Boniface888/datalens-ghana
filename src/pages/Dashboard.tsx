import { Link } from "react-router";
import { regionName, slug, syncView } from "../lib/routes";
import { useState, useEffect } from "react";
import {
  Users,
  Building2,
  House,
  Trees,
  SlidersHorizontal,
  Download,
  Lightbulb,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";
import { regions, fmt, pct } from "../lib/census";

const metrics = {
  count: "Population",
  urban: "Urban population",
  rural: "Rural population",
  households: "Households",
};
type Metric = keyof typeof metrics;
const keys = Object.keys(metrics) as Metric[];
const national = Object.fromEntries(
  keys.map((k) => [k, regions.reduce((a, r) => a + r[k], 0)]),
) as Record<Metric, number>;
const compact = (n: number) =>
  n >= 1000000 ? (n / 1000000).toFixed(2) + "M" : fmt(n);
export function Dashboard({ pick }: { pick: (name: string) => void }) {
  const params = new URLSearchParams(location.search);
  const [metric, setMetric] = useState<Metric>(
    () => keys.find((k) => k === params.get("metric")) ?? "count",
  );
  const [name, setName] = useState(
    () => regionName(params.get("region")) ?? "",
  );
  const [expanded, expand] = useState(params.get("limit") === "16");
  const [filters, toggle] = useState(false);
  const [allRows, showRows] = useState(params.get("detail") === "all");
  useEffect(() => {
    const p = new URLSearchParams();
    if (name) p.set("region", slug(name));
    if (metric !== "count") p.set("metric", metric);
    if (expanded) p.set("limit", "16");
    if (allRows) p.set("detail", "all");
    syncView("/dashboard", p.toString());
  }, [metric, name, expanded, allRows]);
  const chosen = regions.find((r) => r.name === name);
  const area = chosen ?? national;
  const ranked = [...regions].sort((a, b) => b[metric] - a[metric]);
  const top = ranked.slice(0, 2);
  const rows = chosen ? [chosen] : ranked;
  const urban = pct(area.urban, area.count);
  const cards = [
    {
      label: "Population",
      n: compact(area.count),
      icon: Users,
      detail: area.count,
    },
    { label: "Urban", n: urban, icon: Building2, detail: area.urban },
    {
      label: "Rural",
      n: pct(area.rural, area.count),
      icon: Trees,
      detail: area.rural,
    },
    {
      label: "Households",
      n: compact(area.households),
      icon: House,
      detail: area.households,
    },
  ];
  function select(value: string) {
    setName(value);
    if (value) pick(value);
    showRows(false);
  }
  const csv = [
    ["Region", "Year", "Population", "Urban", "Rural", "Households"],
    ...rows.map((r) => [r.name, 2021, r.count, r.urban, r.rural, r.households]),
  ]
    .map((r) => r.join(","))
    .join("\r\n");
  return (
    <div className="report wrap">
      <aside>
        <button
          className="filterToggle"
          aria-expanded={filters}
          aria-controls="filters"
          onClick={() => toggle(!filters)}
        >
          <SlidersHorizontal size={17} /> Filters
        </button>
        <div id="filters" className={filters ? "visiblePanel" : ""}>
          <h2>
            <SlidersHorizontal size={18} /> Filters
          </h2>
          <label>
            Rank regions by
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as Metric)}
            >
              {keys.map((k) => (
                <option key={k} value={k}>
                  {metrics[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Region
            <select value={name} onChange={(e) => select(e.target.value)}>
              <option value="">All regions</option>
              {[...regions]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((r) => (
                  <option key={r.name}>{r.name}</option>
                ))}
            </select>
          </label>
          <label>
            Ranking size
            <select
              value={expanded ? 16 : 5}
              onChange={(e) => expand(e.target.value === "16")}
            >
              <option value="5">Top 5</option>
              <option value="16">All 16 regions</option>
            </select>
          </label>
          <button
            className="reset"
            onClick={() => {
              select("");
              setMetric("count");
              expand(false);
            }}
          >
            <RotateCcw size={14} />
            Reset filters
          </button>
          <Link
            className="maplink"
            to={name ? "/explore?region=" + slug(name) : "/explore"}
          >
            Explore map <ArrowUpRight size={15} />
          </Link>
        </div>
      </aside>
      <div className="workspace">
        <div className="reportTitle">
          <div>
            <h1>Population overview</h1>
            <p>
              {name || "Ghana"} · 2021 Population and Housing Census ·{" "}
              <Link className="econLink" to="/economy">
                Economic trends →
              </Link>
            </p>
          </div>
          <a
            className="btn primary"
            download="DataLens-Ghana-2021.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            <Download size={16} />
            Download CSV
          </a>
        </div>
        <div className="measures" aria-live="polite">
          {cards.map(({ label, n, icon: Icon, detail }) => (
            <article key={label} title={fmt(detail)}>
              <Icon />
              <div>
                {label}
                <strong>{n}</strong>
              </div>
            </article>
          ))}
        </div>
        <div className="panels">
          <article>
            <h2>{expanded ? "All 16" : "Top 5"} regions</h2>
            <p>{metrics[metric]} · Select a bar to inspect a region</p>
            {ranked.slice(0, expanded ? 16 : 5).map((r) => (
              <button
                key={r.name}
                className="rank"
                aria-pressed={name === r.name}
                onClick={() => select(name === r.name ? "" : r.name)}
                title={fmt(r[metric])}
              >
                <span>{r.name}</span>
                <i style={{ width: pct(r[metric], ranked[0][metric]) }} />
                <b>{compact(r[metric])}</b>
              </button>
            ))}
          </article>
          <article>
            <h2>Locality</h2>
            <p>{name || "Ghana"} · Population share</p>
            <div className="locality">
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(var(--accent) " + urban + ",var(--pale) 0)",
                }}
              >
                <b>{compact(area.count)}</b>
              </div>
              <div className="legend">
                <div>
                  Urban <b>{urban}</b>
                </div>
                <div>
                  Rural <b>{pct(area.rural, area.count)}</b>
                </div>
              </div>
            </div>
          </article>
          <article>
            <h2>Regional detail</h2>
            <table>
              <thead>
                <tr>
                  <th>Region</th>
                  <th>{metrics[metric]}</th>
                  <th>National share</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, allRows ? 16 : 3).map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td>{fmt(r[metric])}</td>
                    <td>{pct(r[metric], national[metric])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              className="textlink"
              onClick={() => (chosen ? select("") : showRows(!allRows))}
            >
              {chosen
                ? "Clear region"
                : allRows
                  ? "Show fewer"
                  : "View all 16 regions"}
            </button>
          </article>
          <article className="fact">
            <h2>
              <Lightbulb size={20} />
              {chosen ? "National share" : "Combined share"}
            </h2>
            <strong>
              {pct(
                chosen ? chosen[metric] : top[0][metric] + top[1][metric],
                national[metric],
              )}
            </strong>
            <p>
              {chosen ? chosen.name : top.map((r) => r.name).join(" and ")}{" "}
              {chosen ? "accounts" : "account"} for this share of Ghana’s{" "}
              {metrics[metric].toLowerCase()}.
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}
