import { regions } from "./census";
export const paths = [
  "/",
  "/dashboard",
  "/explore",
  "/compare",
  "/data-explorer",
  "/about",
  "/methodology",
  "/contact",
  "/economy",
  "/data-status",
];
export const slug = (s: string) => s.toLowerCase().replaceAll(" ", "-");
export const regionName = (s: string | null) =>
  regions.find((r) => slug(r.name) === slug(s ?? ""))?.name;
export function comparisonNames(query: URLSearchParams) {
  const names = [
    ...new Set(
      (query.get("regions") ?? "")
        .split(",")
        .map(regionName)
        .filter((n): n is string => !!n),
    ),
  ].slice(0, 5);
  return names.length >= 2 ? names : ["Ashanti", "Greater Accra", "Northern"];
}
export function comparisonUrl(names: string[], indicator: string) {
  const params = new URLSearchParams({ regions: names.map(slug).join(",") });
  if (indicator !== "urban") params.set("indicator", indicator);
  return "/compare?" + params.toString().replaceAll("%2C", ",");
}
export function legacyRoute() {
  const match = location.hash.match(/^#([0-4])(?:\?(.*))?$/);
  if (match)
    history.replaceState(
      history.state,
      "",
      paths[Number(match[1])] + (match[2] ? "?" + match[2] : ""),
    );
}
const memory = new Map<string, string>();
export function remembered(path: string) {
  try {
    return memory.get(path) ?? sessionStorage.getItem("dl:" + path) ?? "";
  } catch {
    return memory.get(path) ?? "";
  }
}
export function remember(path: string, search: string) {
  memory.set(path, search);
  try {
    sessionStorage.setItem("dl:" + path, search);
  } catch {
    /* Storage may be disabled. */
  }
}
export function destination(path: string) {
  const query = remembered(path);
  return (
    path +
    (query
      ? "?" + new URLSearchParams(query).toString().replaceAll("%2C", ",")
      : "")
  );
}
export function syncView(path: string, search: string) {
  if (location.pathname.replace(/\/$/, "") !== path) return;
  remember(path, search);
  const target = destination(path);
  if (location.pathname + location.search !== target)
    history.replaceState(history.state, "", target);
}
export const titles = ["About", "Methodology", "Contact", "Economy", "Data status"];
