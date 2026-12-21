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
export const releases: Record<Exclude<View, "annual">, Dataset> = {
  cpi: {
    title: "Consumer price inflation",
    note: "Each rate compares prices with the same month a year earlier. Headline inflation covers the full basket of goods and services.",
    columns: ["Headline", "Food", "Non-food"],
    rows: [
      ["Aug 2026", 5, 3, 6.8],
      ["Sep 2026", 5.2, 4, 6.2],
      ["Oct 2026", 5.5, 2.8, 7.9],
      ["Nov 2026", 5.4, 2.6, 7.8],
    ],
    sources: [
      [
        "Bank of Ghana · Aug–Oct",
        "https://www.bog.gov.gh/wp-content/uploads/2026/12/Monetary-Policy-Report-November-2026-1.pdf#page=54",
      ],
      [
        "GSS via Ghana News Agency · Nov",
        "https://gna.org.gh/2026/12/inflation-eases-to-5-4-per-cent-in-november/",
      ],
    ],
  },
  gdp: {
    title: "Real GDP growth",
    note: "Growth compares output at constant prices with the same quarter a year earlier. Q1 and Q2 reflect the November report. Q3 is provisional.",
    columns: ["Real GDP growth"],
    rows: [
      ["Q1 2026", 6.4],
      ["Q2 2026", 6],
      ["Q3 2026", 6.9],
    ],
    sources: [
      ["Bank of Ghana · Q1–Q2", decision + "#page=3"],
      [
        "Ghana Statistical Service · Q3",
        "https://www.statsghana.gov.gh/highlights/gdp-performance",
      ],
    ],
  },
  mpc: {
    title: "Monetary policy rate",
    note: "The rate agreed at each Bank of Ghana Monetary Policy Committee meeting. Bars are spaced by meeting, including decisions to hold the rate.",
    columns: ["Policy rate"],
    rows: [
      ["Jan 2026", 15.5],
      ["Mar 2026", 14],
      ["May 2026", 14],
      ["Jul 2026", 14],
      ["Sep 2026", 14],
      ["Nov 2026", 11],
    ],
    sources: [
      [
        "Bank of Ghana · Jan–Sep",
        "https://www.bog.gov.gh/monetary-policy/policy-rate-trends/",
      ],
      ["November decision", decision],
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
