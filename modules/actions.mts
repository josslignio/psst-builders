function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function identifier(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

export function preview(input: unknown): { ids: string[]; more: boolean } {
  if (!record(input) || input.object !== "list" || !Array.isArray(input.data) ||
      typeof input.has_more !== "boolean") throw Error("Invalid actions page.");

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const row of input.data as unknown[]) {
    if (!record(row) || row.object !== "action") throw Error("Invalid action.");
    const { id, executor, status, supersededBy } = row;
    if (!identifier(id) || seen.has(id)) throw Error("Invalid or duplicate action ID.");
    seen.add(id);

    if ((executor !== "agent" && executor !== "psst") ||
        (supersededBy !== null && !identifier(supersededBy))) throw Error("Invalid action routing.");
    switch (status) {
      case "planned":
      case "in_progress":
        if (executor === "agent" && supersededBy === null) ids.push(id);
        break;
      case "new":
      case "done":
      case "declined":
      case "expired":
        break;
      default:
        throw Error("Unknown action status.");
    }
  }
  return { ids, more: input.has_more };
}
