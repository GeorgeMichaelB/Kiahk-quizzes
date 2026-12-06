'use strict';
/* Turns stored responses into CSV or Excel files. */
const ExcelJS = require('exceljs');

const TIME_ZONE = process.env.BACKUP_TIMEZONE || 'Africa/Cairo';

function formatDate(iso) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Stops a spreadsheet from treating a kid's name like "=cmd" as a formula. */
function safeCell(v) {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}

/** Question columns for one week, in the order they first appear. */
function questionColumns(responses) {
  const cols = new Map();
  for (const r of responses) {
    r.answers.forEach((a) => {
      // Later responses overwrite the header text, so headers show the latest wording.
      cols.set(a.qid, a.text);
    });
  }
  return [...cols.entries()].map(([qid, text], i) => ({ qid, header: `Q${i + 1}. ${text}`.slice(0, 250) }));
}

function summaryRow(r) {
  return [
    formatDate(r.submittedAt),
    r.week,
    r.name,
    r.className,
    r.score,
    r.total,
    r.total ? Math.round((r.score / r.total) * 100) : 0,
  ];
}
const SUMMARY_HEADERS = ['Submitted at', 'Week', 'Name', 'Class', 'Score', 'Out of', 'Percent %'];

function formatAnswerCell(a, origin) {
  if (!a) return '';
  if (a.type === 'audio') return a.answer ? `${origin || ''}/uploads/${a.answer}` : '—';
  return `${a.answer || '—'} ${a.isCorrect ? '✔' : '✘'}`;
}

function toCsv(responses, week, origin = '') {
  const list = week ? responses.filter((r) => r.week === week) : responses;
  const cols = week ? questionColumns(list) : [];
  const rows = [[...SUMMARY_HEADERS, ...cols.map((c) => c.header)]];
  for (const r of list) {
    const byId = new Map(r.answers.map((a) => [a.qid, a]));
    rows.push([
      ...summaryRow(r),
      ...cols.map((c) => formatAnswerCell(byId.get(c.qid), origin)),
    ]);
  }
  const esc = (v) => {
    const s = String(safeCell(v ?? ''));
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // The BOM makes Excel open Arabic text correctly.
  return '﻿' + rows.map((row) => row.map(esc).join(',')).join('\r\n');
}

async function toXlsx(responses, weekTitles, origin = '') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kiahk Quizzes';
  wb.created = new Date();

  const headerStyle = (row, color) => {
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
    row.height = 30;
  };

  const all = wb.addWorksheet('All responses', { views: [{ state: 'frozen', ySplit: 1 }] });
  all.columns = SUMMARY_HEADERS.map((h, i) => ({ header: h, width: [18, 8, 28, 20, 8, 8, 10][i] }));
  headerStyle(all.getRow(1), 'FFB3122E');
  for (const r of responses) all.addRow(summaryRow(r).map(safeCell));

  const colors = ['FFC0392B', 'FF1E8449', 'FFD68910', 'FF2E4FB8'];
  for (const week of [1, 2, 3, 4]) {
    const list = responses.filter((r) => r.week === week);
    if (!list.length) continue;
    const cols = questionColumns(list);
    const ws = wb.addWorksheet(`Week ${week}`, { views: [{ state: 'frozen', ySplit: 1, xSplit: 3 }] });
    ws.columns = [
      ...SUMMARY_HEADERS.map((h, i) => ({ header: h, width: [18, 8, 28, 20, 8, 8, 10][i] })),
      ...cols.map((c) => ({ header: c.header, width: 30 })),
    ];
    headerStyle(ws.getRow(1), colors[week - 1]);
    if (weekTitles && weekTitles[week]) ws.headerFooter.oddHeader = weekTitles[week];
    for (const r of list) {
      const byId = new Map(r.answers.map((a) => [a.qid, a]));
      const row = ws.addRow([
        ...summaryRow(r).map(safeCell),
        ...cols.map((c) => {
          const a = byId.get(c.qid);
          if (!a) return '';
          if (a.type === 'audio') return a.answer ? safeCell(`${origin || ''}/uploads/${a.answer}`) : '—';
          return safeCell(a.answer || '—');
        }),
      ]);
      cols.forEach((c, i) => {
        const a = byId.get(c.qid);
        if (!a || typeof a.isCorrect !== 'boolean') return;
        row.getCell(SUMMARY_HEADERS.length + 1 + i).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: a.isCorrect ? 'FFD5F5E3' : 'FFFADBD8' },
        };
      });
    }
  }
  return wb.xlsx.writeBuffer();
}

module.exports = { toCsv, toXlsx, formatDate };
