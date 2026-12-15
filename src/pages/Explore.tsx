import { Link } from "react-router";
import { slug, syncView } from "../lib/routes";
import { useState, useRef, useLayoutEffect } from "react";
import { Plus, Minus, RotateCcw, ArrowRight, MapPin } from "lucide-react";
import boundary from "../lib/boundaries.json";
import { fmt, pct, regions, total } from "../lib/census";
import "./explore.css";

type Region = (typeof regions)[number];
const shapes: Record<string, { d: string; center: number[] }> =
  boundary.regions;
const metrics = {
  count: {
    title: "Population",
    value: (r: Region) => r.count,
    steps: [1e6, 2e6, 3e6, 4e6],
    labels: ["<1M", "1–<2M", "2–<3M", "3–<4M", "4M+"],
  },
  households: {
    title: "Households",
    value: (r: Region) => r.households,
    steps: [200000, 400000, 600000, 1e6],
    labels: ["<200k", "200–<400k", "400–<600k", "600k–<1M", "1M+"],
  },
  urban: {
    title: "Urban share",
    value: (r: Region) => (100 * r.urban) / r.count,
    steps: [30, 40, 50, 60],
    labels: ["<30%", "30–<40%", "40–<50%", "50–<60%", "60%+"],
  },
};
const sorted = [...regions].sort((a, b) => a.name.localeCompare(b.name));
export function Explore({
  region,
  pick,
  comparison,
  update,
}: {
  region: Region;
  pick: (name: string) => void;
  comparison: string[];
  update: (names: string[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  function proceed(replace?: string) {
    if (comparison.includes(region.name)) {
      update(comparison);
    } else {
      if (comparison.length >= 5 && !replace) {
        dialog.current?.showModal();
        return;
      }
      update(
        replace
          ? comparison.map((n) => (n === replace ? region.name : n))
          : [region.name, ...comparison],
      );
    }
    dialog.current?.close();
  }
  const [key, change] = useState<keyof typeof metrics>(() => {
    const k = new URLSearchParams(location.search).get("metric");
    return k === "urban" || k === "households" ? k : "count";
  });
  const [hover, preview] = useState<Region | null>(null);
  const [zoom, scale] = useState(() => {
    const z = Number(new URLSearchParams(location.search).get("zoom"));
    return [2, 3].includes(z) ? z : 1;
  });
  useLayoutEffect(() => {
    const params = new URLSearchParams({ region: slug(region.name) });
    if (key !== "count") params.set("metric", key);
    if (zoom !== 1) params.set("zoom", String(zoom));
    syncView("/explore", params.toString());
  }, [region.name, key, zoom]);
  const frame = useRef<HTMLDivElement>(null);
  const m = metrics[key];
  const display = (r: Region) =>
    key === "urban" ? pct(r.urban, r.count) : fmt(m.value(r));
  const level = (r: Region) =>
    m.steps.filter((step) => m.value(r) >= step).length;
  const rank = regions.filter((r) => m.value(r) > m.value(region)).length + 1;
  const focus = hover ?? region;
  useLayoutEffect(() => {
    const box = frame.current!;
    const [x, y] = shapes[region.name].center;
    box.scrollTo({
      left: (box.scrollWidth * x) / 472 - box.clientWidth / 2,
      top: (box.scrollHeight * y) / 676 - box.clientHeight / 2,
    });
  }, [zoom, region.name]);
  return (
    <div className="atlas">
      <div className="controls">
        <label>
          Indicator
          <select
            value={key}
            onChange={(e) => change(e.target.value as keyof typeof metrics)}
          >
            {Object.entries(metrics).map(([id, v]) => (
              <option key={id} value={id}>
                {v.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Region
          <select value={region.name} onChange={(e) => pick(e.target.value)}>
            {sorted.map((r) => (
              <option key={r.name}>{r.name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="atlasGrid">
        <div className="mapPanel">
          <div className="geoTools">
            {[1, 2, 3].map((n, i) => {
              const Icon = [Plus, Minus, RotateCcw][i];
              const title = ["Zoom in", "Zoom out", "Reset view"][i];
              return (
                <button
                  key={n}
                  aria-label={title}
                  title={title}
                  disabled={i === 0 ? zoom === 3 : zoom === 1}
                  onClick={() =>
                    scale(i === 0 ? zoom + 1 : i === 1 ? zoom - 1 : 1)
                  }
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </div>
          <div className="geoReadout">
            {focus.name} · {display(focus)}
          </div>
          <div ref={frame} className="viewport">
            <svg
              viewBox="0 0 472 676"
              style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
              aria-label="Ghana’s 16 regions"
              onMouseLeave={() => preview(null)}
            >
              {regions.map((r) => (
                <path
                  key={r.name}
                  className={"shade" + level(r)}
                  fillRule="evenodd"
                  d={shapes[r.name].d}
                  role="button"
                  tabIndex={0}
                  aria-label={r.name + ", " + display(r)}
                  aria-pressed={r === region}
                  onMouseEnter={() => preview(r)}
                  onMouseLeave={() => preview(null)}
                  onFocus={() => preview(r)}
                  onBlur={() => preview(null)}
                  onClick={() => {
                    pick(r.name);
                    preview(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      pick(r.name);
                    }
                  }}
                />
              ))}
              <path className="picked" d={shapes[region.name].d} />
              {regions.map((r) => {
                const [x, y] = shapes[r.name].center;
                const words = r.name.split(" ");
                return (
                  <text
                    aria-hidden="true"
                    key={r.name}
                    x={x}
                    y={y - (words.length - 1) * 8}
                    textAnchor="middle"
                  >
                    {words.map((word, i) => (
                      <tspan key={word} x={x} dy={i ? 16 : 0}>
                        {word}
                      </tspan>
                    ))}
                  </text>
                );
              })}
            </svg>
          </div>
          <div className="mapLegend">
            {m.labels.map((l, i) => (
              <span key={l}>
                <i className={"shade" + i} />
                {l}
              </span>
            ))}
          </div>
        </div>
        <aside aria-live="polite">
          <div className="eyeline">
            <MapPin size={17} /> Selected region
          </div>
          <h2>{region.name} Region</h2>
          <p>2021 Population and Housing Census</p>
          <strong>{display(region)}</strong>
          {m.title}
          <dl>
            {[
              ["Regional rank", rank + " of 16"],
              ["Share of Ghana’s population", pct(region.count, total)],
              ["Urban population", fmt(region.urban)],
              ["Rural population", fmt(region.rural)],
              ["Households", fmt(region.households)],
            ].map(([l, v]) => (
              <div key={l}>
                <dt>{l}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <button className="btn primary" onClick={() => proceed()}>
            Compare regions <ArrowRight size={17} />
          </button>
          <dialog ref={dialog} className="swap" aria-labelledby="swapTitle">
            <h2 id="swapTitle">Add {region.name}?</h2>
            <p>
              Five regions are already selected. Choose one to replace or cancel
              to keep your comparison.
            </p>
            {comparison.map((n) => (
              <button key={n} className="btn" onClick={() => proceed(n)}>
                Replace {n}
              </button>
            ))}
            <button
              className="btn primary"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
          </dialog>
          <Link className="btn" to="/data-explorer">
            Browse datasets
          </Link>
        </aside>
      </div>
      <p className="credit">
        2021 regional boundaries · ©{" "}
        <a href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>{" "}
        via{" "}
        <a href="https://www.geoboundaries.org/api/current/gbOpen/GHA/ADM1/">
          geoBoundaries
        </a>{" "}
        · Simplified for display ·{" "}
        <a href="https://creativecommons.org/licenses/by-sa/2.0/">
          CC BY-SA 2.0
        </a>
      </p>
    </div>
  );
}
