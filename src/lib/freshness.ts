// Shared by the public site and the GitHub Actions monitor. All dates use Ghana time.
import fx from "./fx.json" with { type: "json" };
import macro from "./macro.json" with { type: "json" };
import policy from "./policy.json" with { type: "json" };
import annual from "./economy.json" with { type: "json" };

const day = 86400000;
export const workflows = {
  fx: {
    file: "daily-fx.yml",
    title: "Exchange rates",
    time: "Weekdays · 18:35",
  },
  macro: {
    file: "ghana-macro.yml",
    title: "Inflation and GDP",
    time: "Weekdays · 16:17",
  },
  policy: {
    file: "ghana-policy.yml",
    title: "Monetary policy",
    time: "Weekdays · 17:47",
  },
  annual: {
    file: "ghana-world-bank.yml",
    title: "World Bank indicators",
    time: "Mondays · 15:23",
  },
};
type Group = keyof typeof workflows;
export function dueDay(now: number, weekly: boolean) {
  let date = Math.floor(now / day) * day;
  if (now < date + 21 * 3600000) date -= day;
  while (
    weekly
      ? new Date(date).getUTCDay() !== 1
      : [0, 6].includes(new Date(date).getUTCDay())
  )
    date -= day;
  return date;
}
export function status(
  checked: string,
  now: number,
  weekly: boolean,
  expires: number,
) {
  const at = Date.parse(checked);
  if (!Number.isFinite(at) || at > now + 300000 || !Number.isFinite(expires))
    return "Check date invalid";
  if (at < dueDay(now, weekly)) return "Check overdue";
  if (now >= expires) return "Review period";
  return "Checked";
}
const labels = {
  inflation: "Annual inflation",
  growth: "Real GDP growth",
  exchange: "Exchange rate · annual average",
  unemployment: "Unemployment · ILO estimate",
};
export function snapshot(now: number) {
  function item(
    group: Group,
    name: string,
    period: string,
    checked: string,
    expires: number,
    query: string,
  ) {
    return {
      group,
      name,
      period,
      checked,
      state: status(checked, now, group === "annual", expires),
      url: "/economy?" + query,
    };
  }
  const cpi = Object.keys(macro.cpi.history).sort().at(-1)!;
  const gdp = Object.keys(macro.gdp.history).sort().at(-1)!;
  const [year, month] = cpi.split("-").map(Number);
  const [gy, q] = gdp.split("-Q").map(Number);
  const meeting = policy.history.at(-1)!;
  return [
    item(
      "fx",
      "USD, GBP and EUR to GHS",
      fx.date,
      fx.checked,
      Date.parse(fx.date) + 5 * day,
      "view=fx",
    ),
    item(
      "macro",
      "Headline inflation",
      cpi,
      macro.cpi.checked,
      Date.UTC(year, month + 2, 1),
      "view=cpi",
    ),
    item(
      "macro",
      "Quarterly real GDP growth",
      gdp,
      macro.gdp.checked,
      Date.UTC(gy, q * 3 + 4, 1),
      "view=gdp",
    ),
    item(
      "policy",
      "Policy rate",
      meeting.date + " · last meeting",
      policy.checked,
      Date.parse(meeting.date) + 100 * day,
      "view=mpc",
    ),
    ...Object.entries(labels).map(([key, name]) => {
      const k = key as keyof typeof labels;
      const year = annual.rows.filter((r) => r[k] !== undefined).at(-1)!.year;
      return item(
        "annual",
        name,
        String(year),
        annual.checks[k].checked,
        Date.UTC(year + 3, 0, 1),
        "indicator=" + key,
      );
    }),
  ];
}
