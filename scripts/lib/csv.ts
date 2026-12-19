// Parses CSV files of evaluation sources.

/**
 * Returns the records of a CSV text as RFC 4180 describes it: fields separated by commas, records by line breaks, and quoted fields that may contain commas, line breaks, and doubled quotes.
 *
 * The first record is the header, whose fields name the fields of the other records.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false
  const endField = () => {
    row.push(field)
    field = ""
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!
    if (quoted) {
      if (char !== '"') {
        field += char
      } else if (text[index + 1] === '"') {
        field += '"'
        index++
      } else {
        quoted = false
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ",") {
      endField()
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index++
      endRow()
    } else {
      field += char
    }
  }
  if (field || row.length) endRow()
  const [header = [], ...records] = rows
  return records.map(record =>
    Object.fromEntries(header.map((name, index) => [name, record[index] ?? ""])),
  )
}
