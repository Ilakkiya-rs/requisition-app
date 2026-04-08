import ExcelJS from 'exceljs';

const FORMULA_PREFIX_RE = /^[-+=@]/;

const sanitizeCellValue = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trimStart();
  if (trimmed === '') return value;
  return FORMULA_PREFIX_RE.test(trimmed[0]) ? `'${value}` : value;
};

/**
 * Build an xlsx file from sheet data and trigger download. Uses exceljs and
 * neutralises potential CSV/Excel formula injection by prefixing formula-like
 * strings with a leading apostrophe.
 * @param {Array<{ name: string, rows: Array<Array<string|number>>, colWidths?: number[] }>} sheets
 * @param {string} filename
 */
export async function downloadExcel(sheets, filename) {
  const wb = new ExcelJS.Workbook();
  for (const { name, rows, colWidths } of sheets) {
    const ws = wb.addWorksheet(name?.slice(0, 31) || 'Sheet', { views: [{ state: 'frozen', ySplit: 1 }] });
    rows.forEach((row) => ws.addRow(row.map((cell) => sanitizeCellValue(cell))));
    if (colWidths?.length) {
      colWidths.forEach((w, i) => {
        const col = ws.getColumn(i + 1);
        if (col) col.width = w;
      });
    }
  }
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace(/[^\w\-_.]/g, '_') + (filename.endsWith('.xlsx') ? '' : '.xlsx');
  a.click();
  URL.revokeObjectURL(url);
}
