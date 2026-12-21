import test from "node:test";
import assert from "node:assert/strict";
import { monitor } from "./monitor.mjs";
import { dueDay, status, snapshot, workflows } from "../src/lib/freshness.ts";
import { readFileSync } from "node:fs";
const before = Date.parse("2026-12-21T20:59Z"),
  after = before + 60000;
const friday = "2026-12-18T18:35Z";
const next = Date.parse("2027-01-01T00:00Z");
test("weekends and the Monday grace period", () => {
  assert.equal(status(friday, before, false, next), "Checked");
  assert.equal(status(friday, after, false, next), "Check overdue");
  assert.equal(
    dueDay(Date.parse("2026-12-20T22:00Z"), false),
    Date.parse("2026-12-18"),
  );
});
test("weekly deadline and future dates", () => {
  assert.equal(status("2026-12-14T15:23Z", before, true, next), "Checked");
  assert.equal(status("2026-12-14T15:23Z", after, true, next), "Check overdue");
  assert.equal(
    status("2026-12-22T15:23Z", after, true, next),
    "Check date invalid",
  );
});
test("recent retrieval can still have an old reporting period", () => {
  assert.equal(
    status("2026-12-21T10:00Z", after, false, before),
    "Review period",
  );
  assert.equal(status("invalid", after, false, next), "Check date invalid");
});
test("all eight datasets and four configured workflows are present", () => {
  const rows = snapshot(Date.now());
  assert.equal(rows.length, 8);
  const yml = readFileSync(".github/workflows/data-monitor.yml", "utf8");
  for (const [group, w] of Object.entries(workflows)) {
    assert.ok(rows.some((r) => r.group === group));
    const name = readFileSync(".github/workflows/" + w.file, "utf8")
      .split(/\r?\n/)[0]
      .slice(6);
    assert.ok(yml.includes("- " + name));
  }
});
function fake() {
  const writes = [],
    issues = [
      {
        user: { login: "someone" },
        body: "<!-- datalens-ghana-data-monitor-v1 -->",
        number: 1,
      },
    ];
  const runs = {
    conclusion: "success",
    id: 3,
    run_number: 3,
    run_attempt: 1,
    html_url: "https://github.com/example/run",
  };
  async function api(path, method = "GET", data) {
    if (path.startsWith("/actions/"))
      return {
        workflow_runs: [
          path.includes("daily-fx") ? runs : { ...runs, conclusion: "success" },
        ],
      };
    if (method === "GET") return issues;
    writes.push([path, method, data]);
    if (method === "POST")
      issues.push({
        number: 2,
        user: { login: "github-actions[bot]" },
        ...data,
      });
    else Object.assign(issues[1], data);
  }
  return { api, writes, runs };
}
test("failure opens a single alert, changed problems update it and recovery closes it", async () => {
  const { api, writes, runs } = fake();
  const run = () => monitor(api, after, null, []);
  await run();
  assert.equal(writes.length, 0);
  runs.conclusion = "failure";
  await run();
  await run();
  assert.equal(writes.length, 1);
  assert.equal(writes[0][1], "POST");
  runs.conclusion = "cancelled";
  await run();
  assert.equal(writes[1][0], "/issues/2");
  runs.conclusion = "success";
  await run();
  assert.equal(writes[2][2].state, "closed");
});
test("late checks trigger a notification independently of successful runs", async () => {
  const { api, writes } = fake();
  await monitor(api, after, null, [
    { state: "Check overdue", name: "CPI", checked: friday },
  ]);
  assert.match(writes[0][2].body, /CPI · Check overdue/);
});
test("completed event overrides delayed run list", async () => {
  const { api, writes, runs } = fake();
  await monitor(
    api,
    after,
    {
      ...runs,
      path: ".github/workflows/daily-fx.yml",
      run_number: 4,
      conclusion: "failure",
    },
    [],
  );
  assert.equal(writes.length, 1);
});
test("API failures cannot falsely resolve a problem", async () => {
  await assert.rejects(
    monitor(
      async () => {
        throw new Error("API unavailable");
      },
      after,
      null,
      [],
    ),
    /API unavailable/,
  );
});
