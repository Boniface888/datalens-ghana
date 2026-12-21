import { snapshot, workflows } from "../src/lib/freshness.ts";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const marker = "<!-- datalens-ghana-data-monitor-v1 -->";
const title = "DataLens Ghana · Data updates need attention";

export function findings(rows, runs) {
  const problems = rows
    .filter((r) => r.state !== "Checked")
    .map((r) => r.name + " · " + r.state + " (last check " + r.checked + ")");
  for (const [key, group] of Object.entries(workflows)) {
    const run = runs[key];
    if (!run) problems.push(group.title + " · No completed run on main");
    else if (run.conclusion !== "success")
      problems.push(
        group.title + " · " + run.conclusion + " · " + run.html_url,
      );
  }
  return problems;
}

export async function monitor(api, now, trigger, rows = snapshot(now)) {
  const runs = {};
  for (const [key, group] of Object.entries(workflows)) {
    const result = await api(
      "/actions/workflows/" +
        group.file +
        "/runs?branch=main&status=completed&per_page=1",
    );
    const recent = result.workflow_runs[0];
    runs[key] =
      trigger?.path?.endsWith("/" + group.file) &&
      (!recent ||
        trigger.run_number > recent.run_number ||
        (trigger.id === recent.id && trigger.run_attempt > recent.run_attempt))
        ? trigger
        : recent;
  }
  const problems = findings(rows, runs);
  const body = [
    marker,
    "The monitor found the following problems on main.",
    ...problems.map((p) => "- " + p),
    "",
    "Review the source and workflow logs before rerunning the affected update. This issue closes automatically after recovery.",
  ].join("\n");
  let issue;
  for (let page = 1; !issue; page++) {
    const list = await api("/issues?state=open&per_page=100&page=" + page);
    issue = list.find(
      (i) =>
        !i.pull_request &&
        i.user.login === "github-actions[bot]" &&
        i.body?.startsWith(marker),
    );
    if (list.length < 100) break;
  }
  if (problems.length) {
    if (!issue) await api("/issues", "POST", { title, body });
    else if (issue.body !== body)
      await api("/issues/" + issue.number, "PATCH", { body });
  } else if (issue)
    await api("/issues/" + issue.number, "PATCH", {
      state: "closed",
      state_reason: "completed",
    });
  return problems;
}

async function github(path, method = "GET", data) {
  const repo = process.env.GITHUB_REPOSITORY;
  const res = await fetch("https://api.github.com/repos/" + repo + path, {
    method,
    headers: {
      Authorization: "Bearer " + process.env.GH_TOKEN,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!res.ok)
    throw new Error(
      "GitHub " + method + " " + path + " returned " + res.status,
    );
  return res.json();
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.env.GITHUB_ACTIONS === "true" && process.env.GH_TOKEN) {
    const event = JSON.parse(
      readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
    );
    const problems = await monitor(github, Date.now(), event.workflow_run);
    if (problems.length) {
      console.error(problems.join("\n"));
      process.exitCode = 1;
    } else console.log("All four workflows and eight data checks are healthy.");
  } else
    console.table(
      snapshot(Date.now()).map(({ name, period, checked, state }) => ({
        name,
        period,
        checked,
        state,
      })),
    );
}
