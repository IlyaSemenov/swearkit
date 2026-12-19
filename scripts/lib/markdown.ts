/** Formats rows as a Markdown table with the given header, aligning columns after the first to the right, or, with `alignLeft`, every column to the left. */
export function formatTable(header: string[], rows: string[][], alignLeft = false): string {
  const separator = header.map((_, i) => (i && !alignLeft ? "---:" : "---"))
  return [header, separator, ...rows].map(cells => `| ${cells.join(" | ")} |`).join("\n")
}
