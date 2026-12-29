// Display a result from a completed doctor command. Never claim a live URL from a diagnostic.
export function summarize(report: unknown) {
  if (!report || typeof report !== "object" ||
      !("command" in report) || report.command !== "doctor" ||
      !("contract" in report) || typeof report.contract !== "string" ||
      !/^1\.(0|[1-9]\d{0,3})$/.test(report.contract) ||
      !("exit" in report) || !("checks" in report) || !Array.isArray(report.checks)) return "invalid";

  let verified = false;
  let empty = false;
  let failed = false;
  let waiting = false;
  for (const row of report.checks as unknown[]) {
    if (!row || typeof row !== "object" || !("check" in row) || typeof row.check !== "string" ||
        !row.check || !("status" in row)) return "invalid";
    switch (row.status) {
      case "passed":
        if (row.check === "verify") verified = true;
        break;
      case "information":
        if (row.check === "pages" && "message" in row && row.message &&
            typeof row.message === "object" && "id" in row.message && row.message.id === "P41") empty = true;
        break;
      case "failed": failed = true; break;
      case "waiting": waiting = true; break;
      default: return "invalid";
    }
  }
  if (report.exit === 4) return "unreachable";
  if (report.exit === 1) return "failed";
  if (report.exit === 3 && !failed) return "waiting";
  if (report.exit !== 0 || failed || waiting || !verified) return "invalid";
  return empty ? "checks-passed-no-pages" : "checks-passed";
}
