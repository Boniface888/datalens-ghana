import { comparisonUrl, syncView } from "../lib/routes";
import { useState, useEffect } from "react";
import { Download, Lightbulb, X, RotateCcw } from "lucide-react";
import { regions, fmt } from "../lib/census";
import "./compare.css";

type Region = (typeof regions)[number];
const metrics = [
  { title: "Population", value: (r: Region) => r.count, unit: "people" },
  {
    title: "Urban share",
    value: (r: Region) => (100 * r.urban) / r.count,
    unit: "percentage points",
  },
  {
    title: "Rural share",
    value: (r: Region) => (100 * r.rural) / r.count,
    unit: "percentage points",
  },
  {
    title: "Households",
    value: (r: Region) => r.households,
    unit: "households",
  },
];
const colors = ["var(--accent)", "#4089ed", "#b356dd", "#df8a20", "#e45b78"];
export function Compare({
  names,
  update,
}: {
  names: string[];
  update: (values: string[]) => void;
}) {
  const indicators = ["population", "urban", "rural", "households"];
  const [index, change] = useState(() => {
    const i = indicators.indexOf(
      new URLSearchParams(location.search).get("indicator") ?? "",
    );
    return i < 0 ? 1 : i;
  });
  const query = comparisonUrl(names, indicators[index]).split("?")[1];
  useEffect(() => syncView("/compare", query), [query]);
  const rows = names.map((n) => regions.find((r) => r.name === n)!);
  const metric = metrics[index];
  const percent = metric.unit === "percentage points";
  const order = [...rows].sort((a, b) => metric.value(b) - metric.value(a));
  const high = order[0],
    low = order[order.length - 1];
  const gap = metric.value(high) - metric.value(low);
  const scale = percent ? 100 : metric.value(high);
  const csv = [
    [
      "Region",
      "Year",
      "Population",
      "Urban share (%)",
      "Rural share (%)",
      "Households",
      "Urban population",
      "Rural population",
    ],
    ...rows.map((r) => [
      r.name,
      2021,
      r.count,
      metrics[1].value(r).toFixed(4),
      metrics[2].value(r).toFixed(4),
      r.households,
      r.urban,
      r.rural,
    ]),
  ]
    .map((line) => line.join(","))
    .join("\r\n");
  const dot = (i: number) => (
    <i aria-hidden="true" style={{ background: colors[i] }} />
  );
  return (
    <div className="wrap comparison">
      <div className="compareTitle">
        <div>
          <h1>Compare regions</h1>
          <p>2021 Population and Housing Census</p>
        </div>
        <a
          className="btn primary"
          download="Ghana-regions-2021.csv"
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
        >
          <Download size={16} />
          Download CSV
        </a>
      </div>
      <div className="choices">
        {names.map((n, i) => (
          <button
            key={n}
            aria-label={"Remove " + n}
            disabled={names.length === 2}
            title={
              names.length === 2
                ? "Add another region before removing one"
                : "Remove " + n
            }
            onClick={() => update(names.filter((v) => v !== n))}
          >
            {dot(i)}
            {n}
            <X size={15} />
          </button>
        ))}
        {names.length < 5 && (
          <select
            aria-label="Add region"
            value=""
            onChange={(e) => update([...names, e.target.value])}
          >
            <option value="" disabled>
              + Add region
            </option>
            {regions
              .filter((r) => !names.includes(r.name))
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((r) => (
                <option key={r.name}>{r.name}</option>
              ))}
          </select>
        )}
        <button
          className="restart"
          onClick={() => {
            update(["Ashanti", "Greater Accra", "Northern"]);
            change(1);
          }}
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>
      {names.length === 2 && <p>Add another region before removing one.</p>}
      {names.length === 5 && (
        <p>Five regions selected. Remove one to add another.</p>
      )}
      <section className="matrix">
        <h2>Population and housing</h2>
        <div
          className="scroll"
          tabIndex={0}
          role="region"
          aria-label="Regional statistics"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Indicator</th>
                {names.map((n, i) => (
                  <th scope="col" key={n}>
                    {dot(i)}
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((m, i) => (
                <tr key={m.title} className={index === i ? "highlight" : ""}>
                  <th scope="row">
                    <button
                      aria-pressed={index === i}
                      onClick={() => change(i)}
                    >
                      {m.title}
                    </button>
                  </th>
                  {rows.map((r) => (
                    <td key={r.name}>
                      {i === 1 || i === 2
                        ? m.value(r).toFixed(1) + "%"
                        : fmt(m.value(r))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="compareGrid">
        <section>
          <div className="compareTitle">
            <h2>Comparison</h2>
            <select
              aria-label="Chart indicator"
              value={index}
              onChange={(e) => change(Number(e.target.value))}
            >
              {metrics.map((m, i) => (
                <option key={i} value={i}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
          {rows.map((r, i) => (
            <div className="compareBar" key={r.name}>
              <span>{r.name}</span>
              <div>
                <i
                  style={{
                    width: (100 * metric.value(r)) / scale + "%",
                    background: colors[i],
                  }}
                />
              </div>
              <b>
                {percent
                  ? metric.value(r).toFixed(1) + "%"
                  : fmt(metric.value(r))}
              </b>
            </div>
          ))}
        </section>
        <section className="gapCard" aria-live="polite">
          <h2>
            <Lightbulb size={20} />
            {metric.title} gap
          </h2>
          <strong>
            {percent ? gap.toFixed(1) : fmt(gap)} <span>{metric.unit}</span>
          </strong>
          <p>
            {high.name} (highest) compared with {low.name} (lowest).
          </p>
          {percent && (
            <small>Calculated before rounding the displayed shares.</small>
          )}
        </section>
      </div>
    </div>
  );
}
