import { Link } from "react-router";
import { syncView } from "../lib/routes";
import { useState, useEffect } from "react";
import {
  Users,
  BookOpen,
  Droplets,
  House,
  Search,
  Download,
  Columns2,
  ArrowUpDown,
  ExternalLink,
} from "lucide-react";
import {
  regions,
  topics,
  source,
  localitySource,
  housingSource,
} from "../lib/census";
import extra from "../lib/regional.json";
import "./dataExplorer.css";

// GSS 2021 PHC: 3D table 5.1, 3M table 5.3 and 3K table 5.1, keyed by region.
const records = regions
  .map((r) => {
    const [age, literate, base, basic, residents, size] =
      extra[r.name as keyof typeof extra];
    return {
      ...r,
      age,
      literate,
      base,
      basic,
      residents,
      size,
      year: 2021,
      literacy: (100 * literate) / age,
      access: (100 * basic) / base,
      urbanShare: (100 * r.urban) / r.count,
      ruralShare: (100 * r.rural) / r.count,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
const dictionary = {
  name: ["Region", "Administrative region in the 2021 census."],
  year: ["Year", "Census reference year."],
  count: ["Population", "All people enumerated in the region."],
  urbanShare: [
    "Urban share (%)",
    "Urban population divided by total regional population × 100.",
  ],
  ruralShare: [
    "Rural share (%)",
    "Rural population divided by total regional population × 100.",
  ],
  urban: ["Urban", "People enumerated in urban localities."],
  rural: ["Rural", "Regional population minus urban population."],
  male: ["Male", "People recorded as male."],
  female: ["Female", "Regional population minus male population."],
  age: ["Population 6+", "People aged six years and older."],
  literate: ["Literate", "People aged six or older classified as literate."],
  literacy: [
    "Literacy rate (%)",
    "Literate people as a percentage of the population aged six and older.",
  ],
  base: [
    "Households covered",
    "Households included in Table 5.3 of Volume 3M. This base differs from the housing table.",
  ],
  basic: [
    "Basic service",
    "Households using an improved drinking water source within a 30-minute round trip.",
  ],
  access: [
    "Basic access (%)",
    "Households with basic service divided by households covered × 100.",
  ],
  residents: [
    "Household population",
    "People living in households, excluding the non-household population.",
  ],
  households: [
    "Households",
    "Number of households in the housing report, Volume 3K.",
  ],
  size: [
    "Household size",
    "Average persons per household as published, rounded to one decimal place.",
  ],
};
type Field = keyof typeof dictionary;
const datasets: {
  name: string;
  icon: typeof Users;
  cols: Field[];
  refs: [string, string][];
}[] = [
  {
    name: "Population by region",
    icon: Users,
    cols: [
      "count",
      "urbanShare",
      "ruralShare",
      "urban",
      "rural",
      "male",
      "female",
    ],
    refs: [
      ["3C · Table 5.1 — Population", source],
      ["3C · Table 5.2 — Urban population", localitySource],
    ],
  },
  {
    name: "Literacy by region",
    icon: BookOpen,
    cols: ["age", "literate", "literacy"],
    refs: [
      [
        "3D · Table 5.1 — Literacy and education",
        topics[1].url.split("#")[0] + "#page=54",
      ],
    ],
  },
  {
    name: "Drinking water access",
    icon: Droplets,
    cols: ["base", "basic", "access"],
    refs: [
      [
        "3M · Table 5.3 — Water and sanitation",
        "https://census2021.statsghana.gov.gh/gssmain/fileUpload/reportthemesub/Volume%203M_Water%20and%20Sanitation_240222a.pdf#page=65",
      ],
    ],
  },
  {
    name: "Household size",
    icon: House,
    cols: ["residents", "households", "size"],
    refs: [["3K · Table 5.1 — Housing characteristics", housingSource]],
  },
];
const tabs = ["Preview", "Variables", "Source & updates"];
const slugs = ["population", "literacy", "water", "households"];
function findDatasets(query: string) {
  return datasets.filter((d) =>
    [d.name, ...d.cols.map((k) => dictionary[k][0])]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
}
function restore() {
  const params = new URLSearchParams(location.search);
  const id = Math.max(0, slugs.indexOf(params.get("dataset") ?? ""));
  const list = (key: string) => params.get(key)?.split(",") ?? [];
  const names = records
    .map((r) => r.name)
    .filter((n) => list("regions").includes(n));
  const selected = datasets[id].cols.filter((k) => list("fields").includes(k));
  const fields = selected.length ? selected : datasets[id].cols.slice(0, 3);
  const sort: Field =
    ["name" as const, "year" as const, ...fields].find(
      (k) => k === params.get("sort"),
    ) ?? "name";
  const page = Math.max(
    0,
    Math.min(
      Math.floor(((names.length || records.length) - 1) / 6),
      Math.floor(Number(params.get("page")) || 0),
    ),
  );
  return {
    id,
    names,
    fields,
    sort,
    page,
    dir: params.get("dir") === "desc" ? -1 : 1,
    format: params.get("format") === "JSON" ? "JSON" : "CSV",
    tab: Math.max(0, tabs.indexOf(params.get("tab") ?? "")),
  };
}
export function DataExplorer() {
  const [start] = useState(restore);
  const [id, choose] = useState(start.id),
    [q, search] = useState(""),
    [tab, show] = useState(start.tab),
    [names, filter] = useState(start.names),
    [fields, columns] = useState(start.fields),
    [sort, order] = useState<Field>(start.sort),
    [dir, reverse] = useState(start.dir),
    [format, setFormat] = useState(start.format),
    [page, go] = useState(start.page),
    [panel, setPanel] = useState("");
  const ds = datasets[id];
  const matches = findDatasets(q);
  useEffect(() => {
    const params = new URLSearchParams({ dataset: slugs[id] });
    if (names.length) params.set("regions", names.join(","));
    if (fields.join() !== ds.cols.slice(0, 3).join())
      params.set("fields", fields.join(","));
    if (sort !== "name") params.set("sort", sort);
    if (dir === -1) params.set("dir", "desc");
    if (page) params.set("page", String(page));
    if (tab) params.set("tab", tabs[tab]);
    if (format === "JSON") params.set("format", format);
    syncView("/data-explorer", params.toString());
  }, [id, ds, names, fields, sort, dir, page, tab, format]);
  function searchFor(value: string) {
    search(value);
    const found = findDatasets(value);
    if (found.length === 1) {
      const next = datasets.indexOf(found[0]);
      if (next !== id) {
        choose(next);
        reset(next);
      }
      show(0);
    }
  }
  const keys: Field[] = [
    "name",
    "year",
    ...ds.cols.filter((k) => fields.includes(k)),
  ];
  const rows = records
    .filter((r) => !names.length || names.includes(r.name))
    .sort(
      (a, b) =>
        dir *
        (sort === "name" ? a.name.localeCompare(b.name) : a[sort] - b[sort]),
    );
  function reset(i = id) {
    go(0);
    order("name");
    reverse(1);
    filter([]);
    columns(datasets[i].cols.slice(0, 3));
    setPanel("");
  }
  const labels = keys.map((k) => dictionary[k][0]);
  const values = rows.map((r) =>
    keys.map((k) =>
      typeof r[k] === "number" ? Number(r[k].toFixed(4)) : r[k],
    ),
  );
  const json = format === "JSON";
  const data = json
    ? JSON.stringify(
        values.map((row) =>
          Object.fromEntries(labels.map((l, i) => [l, row[i]])),
        ),
        null,
        2,
      )
    : [labels, ...values].map((row) => row.join(",")).join("\r\n");
  const toggle = (v: string) => setPanel(panel === v ? "" : v);
  return (
    <div className="wrap explorer">
      <div className="exTitle">
        <h1>Data Explorer</h1>
        <span>2021 Census</span>
      </div>
      <div className="econShortcut">
        <Link className="econLink" to="/economy">
          Economic trends & downloads · 2010–2025 →
        </Link>
      </div>
      <label className="find">
        <Search size={19} />
        <input
          type="search"
          aria-label="Search datasets"
          placeholder="Search census datasets"
          value={q}
          onChange={(e) => searchFor(e.target.value)}
        />
      </label>
      <div className="exGrid">
        <aside>
          <h2>Datasets</h2>
          {matches.map((d) => {
            const i = datasets.indexOf(d);
            return (
              <button
                key={d.name}
                aria-pressed={i === id}
                onClick={() => {
                  choose(i);
                  reset(i);
                  show(0);
                  search("");
                }}
              >
                <d.icon size={19} />
                {d.name}
              </button>
            );
          })}

          {q && <button onClick={() => search("")}>Clear search</button>}
        </aside>
        {!matches.includes(ds) ? (
          <section role="status">
            <h2>
              {matches.length ? "Choose a dataset" : "No matching datasets"}
            </h2>
            <p>
              {matches.length
                ? "Select a matching dataset to preview and download it."
                : "Try population, literacy, drinking water or households."}
            </p>
          </section>
        ) : (
          <section>
            <div className="exHead">
              <h2>{ds.name}</h2>
              <div className="export">
                <select
                  aria-label="File format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                >
                  <option>CSV</option>
                  <option>JSON</option>
                </select>
                <a
                  className="btn primary"
                  download={
                    "Ghana-" +
                    ds.name.replaceAll(" ", "-") +
                    "-2021." +
                    format.toLowerCase()
                  }
                  href={
                    "data:" +
                    (json ? "application/json" : "text/csv") +
                    ";charset=utf-8," +
                    encodeURIComponent(data)
                  }
                >
                  <Download size={16} />
                  Download {names.length ? "filtered " : ""}
                  {format}
                </a>
              </div>
            </div>
            <div className="exTabs">
              {tabs.map((title, i) => (
                <button
                  key={title}
                  aria-pressed={tab === i}
                  onClick={() => {
                    show(i);
                    setPanel("");
                  }}
                >
                  {title}
                </button>
              ))}
            </div>
            {tab === 0 ? (
              <>
                <div className="exTools">
                  <button
                    aria-expanded={panel === "regions"}
                    onClick={() => toggle("regions")}
                  >
                    {names.length ? names.length + " selected" : "All regions"}{" "}
                    ▾
                  </button>
                  <span>2021</span>
                  <button
                    aria-expanded={panel === "columns"}
                    onClick={() => toggle("columns")}
                  >
                    <Columns2 size={15} /> Columns
                  </button>
                  <button onClick={() => reset()}>Reset</button>
                </div>
                {panel && (
                  <div className="checks">
                    {panel === "regions"
                      ? records.map(({ name }) => (
                          <label key={name}>
                            <input
                              type="checkbox"
                              checked={names.includes(name)}
                              onChange={() => {
                                go(0);
                                filter(
                                  names.includes(name)
                                    ? names.filter((n) => n !== name)
                                    : [...names, name],
                                );
                              }}
                            />
                            {name}
                          </label>
                        ))
                      : ds.cols.map((k) => (
                          <label key={k}>
                            <input
                              type="checkbox"
                              checked={fields.includes(k)}
                              disabled={
                                fields.length === 1 && fields.includes(k)
                              }
                              onChange={() => {
                                columns(
                                  fields.includes(k)
                                    ? fields.filter((f) => f !== k)
                                    : [...fields, k],
                                );
                                if (sort === k) {
                                  order("name");
                                  reverse(1);
                                }
                                go(0);
                              }}
                            />
                            {dictionary[k][0]}
                          </label>
                        ))}
                    <button onClick={() => setPanel("")}>Done</button>
                  </div>
                )}
                <div
                  className="scroll"
                  tabIndex={0}
                  role="region"
                  aria-label="Dataset preview"
                >
                  <table>
                    <thead>
                      <tr>
                        {keys.map((k) => (
                          <th
                            key={k}
                            aria-sort={
                              sort === k
                                ? dir === 1
                                  ? "ascending"
                                  : "descending"
                                : "none"
                            }
                          >
                            <button
                              onClick={() => {
                                reverse(sort === k ? -dir : 1);
                                order(k);
                                go(0);
                              }}
                            >
                              {dictionary[k][0]}{" "}
                              {sort === k ? (
                                dir === 1 ? (
                                  "↑"
                                ) : (
                                  "↓"
                                )
                              ) : (
                                <ArrowUpDown size={12} />
                              )}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(page * 6, page * 6 + 6).map((r) => (
                        <tr key={r.name}>
                          {keys.map((k) => (
                            <td key={k}>
                              {dictionary[k][0].includes("%")
                                ? Number(r[k]).toFixed(1) + "%"
                                : k === "size"
                                  ? r.size.toFixed(1)
                                  : k === "year" || k === "name"
                                    ? r[k]
                                    : r[k].toLocaleString("en-US")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pager">
                  <span>
                    Showing {page * 6 + 1}–{Math.min(page * 6 + 6, rows.length)}{" "}
                    of {rows.length} regions
                  </span>
                  <button disabled={!page} onClick={() => go(page - 1)}>
                    Previous
                  </button>
                  <button
                    disabled={(page + 1) * 6 >= rows.length}
                    onClick={() => go(page + 1)}
                  >
                    Next
                  </button>
                </div>
                <p>
                  Download includes all {rows.length} matching regions and the
                  displayed columns.
                </p>
              </>
            ) : tab === 1 ? (
              <dl>
                {(["name", "year", ...ds.cols] as Field[]).map((k) => (
                  <div key={k}>
                    <dt>{dictionary[k][0]}</dt>
                    <dd>{dictionary[k][1]}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="refs">
                <h3>Ghana Statistical Service</h3>
                <p>2021 Population and Housing Census · General Report</p>
                {ds.refs.map(([l, url]) => (
                  <a key={l} href={url}>
                    {l}
                    <ExternalLink size={15} />
                  </a>
                ))}
                <p>
                  Historical snapshot. This dataset is updated manually. No
                  automatic update checks are running.
                </p>
                <p>
                  {id === 2
                    ? "The drinking water table covers 8,356,966 households. The housing table counts 8,365,174. Each indicator uses its own published base. "
                    : ""}
                  Percentages use unrounded counts. The preview shows one
                  decimal place and exports retain up to four.
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
