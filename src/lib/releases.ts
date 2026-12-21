import policy from "./policy.json";
import macro from "./macro.json";
import snapshot from "./fx.json";
export const views = [
  { id: "annual", label: "Annual trends" },
  { id: "cpi", label: "Monthly inflation" },
  { id: "gdp", label: "Quarterly GDP" },
  { id: "mpc", label: "Policy decisions" },
  { id: "fx", label: "Daily FX" },
] as const;
export type View = (typeof views)[number]["id"];
const decision =
  "https://www.bog.gov.gh/wp-content/uploads/2026/12/MPC-Decision-Statement-November-2026-101226.pdf";
type Dataset = {
  title: string;
  note: string;
  columns: string[];
  rows: [string, ...number[]][];
  sources: [string, string][];
};
const categories: Record<string, number[]> = {
  "2026-08": [3, 6.8],
  "2026-09": [4, 6.2],
  "2026-10": [2.8, 7.9],
  "2026-11": [2.6, 7.8],
};
const gss: [string, string] = [
  "Ghana Statistical Service · Ghana at a Glance",
  "https://www.statsghana.gov.gh/",
];
export function checkDetails(view: "gdp" | "cpi") {
  const { checked, history } = macro[view];
  const [year, period] = Object.keys(history).sort().at(-1)!.split("-");
  const expiry = Date.UTC(
    Number(year),
    view === "gdp" ? Number(period.slice(1)) * 3 + 4 : Number(period) + 2,
    1,
  );
  return {
    checked: new Date(checked).toLocaleString("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    expiry,
  };
}
export const releases: Record<Exclude<View, "annual">, Dataset> = {
  cpi: {
    title: "Consumer price inflation",
    note: "Each rate compares prices with the same month a year earlier. Headline inflation covers the full basket of goods and services.",
    columns: ["Headline", "Food", "Non-food"],
    rows: Object.entries(macro.cpi.history)
      .sort()
      .map(([period, value]): [string, ...number[]] => [
        new Date(period + "-01").toLocaleString("en-GB", {
          timeZone: "UTC",
          month: "short",
          year: "numeric",
        }),
        value,
        ...(categories[period] ?? []),
      ]),
    sources: [
      gss,
      [
        "Bank of Ghana · Aug–Oct 2026",
        "https://www.bog.gov.gh/wp-content/uploads/2026/12/Monetary-Policy-Report-November-2026-1.pdf#page=54",
      ],
      [
        "GSS via Ghana News Agency · Nov 2026",
        "https://gna.org.gh/2026/12/inflation-eases-to-5-4-per-cent-in-november/",
      ],
    ],
  },
  gdp: {
    title: "Real GDP growth",
    note: "Growth compares output at constant prices with the same quarter a year earlier. Q1 and Q2 of 2026 reflect the November report. Initial estimates can be revised.",
    columns: ["Real GDP growth"],
    rows: Object.entries(macro.gdp.history)
      .sort()
      .map(([period, value]): [string, ...number[]] => [
        period.split("-").reverse().join(" "),
        value,
      ]),
    sources: [
      gss,
      ["Bank of Ghana · Q1–Q2 2026", decision + "#page=3"],
      [
        "Ghana Statistical Service · Q3 2026",
        "https://www.statsghana.gov.gh/highlights/gdp-performance",
      ],
    ],
  },
  mpc: {
    title: "Monetary policy rate",
    note: "The chart shows the last six Monetary Policy Committee decisions, including unchanged rates. Dates mark the end of each meeting. The table and CSV include every recorded meeting since January 2026.",
    columns: ["Policy rate"],
    rows: policy.history.map(({ date, rate }): [string, number] => [
      new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
      rate,
    ]),
    sources: [
      ["Bank of Ghana · Current rate", "https://www.bog.gov.gh/"],
      [
        "Policy rate history",
        "https://www.bog.gov.gh/monetary-policy/policy-rate-trends/",
      ],
      ["November 2026 decision", decision],
    ],
  },
  fx: {
    title: "Interbank exchange rates",
    note: "Ghana cedis per unit of foreign currency. Bank of Ghana interbank rates may differ from retail quotes. Only one trading day is available here.",
    columns: ["Buying", "Selling", "Mid rate"],
    rows: Object.entries(snapshot.rates).map(
      ([currency, rates]): [string, ...number[]] => [
        currency + "/GHS",
        ...rates,
      ],
    ),
    sources: [
      [
        "Bank of Ghana · Daily rates",
        "https://www.bog.gov.gh/treasury-and-the-markets/daily-interbank-fx-rates/",
      ],
      [
        "Historical rates",
        "https://www.bog.gov.gh/treasury-and-the-markets/historical-interbank-fx-rates/",
      ],
    ],
  },
};
const dateOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;
export const fxDate = new Date(snapshot.date).toLocaleDateString(
  "en-GB",
  dateOptions,
);
export const fxChecked =
  new Date(snapshot.checked).toLocaleString("en-GB", {
    ...dateOptions,
    hour: "2-digit",
    minute: "2-digit",
  }) + " GMT";
export const fxExpiry = Date.parse(snapshot.date) + 5 * 86400000;
