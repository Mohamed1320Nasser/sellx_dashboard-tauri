/** Reads an Excel (.xlsx) or CSV file in the browser into rows of text cells (the first sheet with data) */

export const SPREADSHEET_EXT = /\.(xlsx|csv|txt)$/i;
const MAX_ROWS = 600;
const MAX_COLS = 30;

export async function readSpreadsheet(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) throw new Error("صيغة Excel القديمة (.xls) غير مدعومة. افتح الملف واحفظه بصيغة .xlsx أو CSV.");
  const rows = name.endsWith(".xlsx") ? await readXlsx(file) : readCsv(await decode(file));
  const cleaned = rows
    .map(r => r.slice(0, MAX_COLS).map(c => String(c ?? "").trim()))
    .filter(r => r.some(Boolean));
  if (!cleaned.length) throw new Error("الملف فارغ: لم نجد صفوفاً فيه");
  return cleaned.slice(0, MAX_ROWS);
}

async function readXlsx(file: File): Promise<string[][]> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("تعذر فتح ملف Excel. تأكد أنه ملف .xlsx سليم وغير محمي بكلمة مرور.");
  }
  for (const ws of wb.worksheets) {
    const out: string[][] = [];
    ws.eachRow({ includeEmpty: false }, row => {
      if (out.length >= MAX_ROWS) return;
      const cells: string[] = [];
      for (let c = 1; c <= Math.min(row.cellCount, MAX_COLS); c++) cells.push(row.getCell(c).text ?? "");
      out.push(cells);
    });
    if (out.some(r => r.some(c => c.trim()))) return out;
  }
  return [];
}

/** Excel saves Arabic CSV files as Windows-1256 unless told otherwise */
async function decode(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^\uFEFF/, "");
  } catch {
    return new TextDecoder("windows-1256").decode(buf);
  }
}

/** CSV with quotes; the delimiter (comma, semicolon or tab) is guessed from the first line */
function readCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = [",", ";", "\t"].map(d => ({ d, n: first.split(d).length })).sort((a, b) => b.n - a.n)[0].d;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < MAX_ROWS; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}
