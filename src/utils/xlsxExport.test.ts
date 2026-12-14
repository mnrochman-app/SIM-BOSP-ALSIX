import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { createDefaultAppState } from '../data/defaultData';
import { buildRkasXlsxWorkbook } from './xlsxExport';

test('buildRkasXlsxWorkbook builds Kertas Kerja RKAS 2027 and Rekap 12 Komponen & 8 SNP sheets', () => {
  const state = createDefaultAppState();
  const wb = buildRkasXlsxWorkbook(state);

  assert.deepEqual(wb.SheetNames, [
    'Kertas Kerja RKAS 2027',
    'Rekap 12 Komponen & 8 SNP',
  ]);

  const sheet1 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['Kertas Kerja RKAS 2027'],
    { header: 1, defval: '' }
  );
  const flat1 = sheet1.flat().map((v) => String(v));
  assert.ok(
    flat1.some((cell) => cell.includes('Penerima BOSP Pertama Kali TA 2027'))
  );
  assert.ok(flat1.some((cell) => cell.includes('YWAM')));

  const totalRow = sheet1.find(
    (row) => Array.isArray(row) && row[7] === 'TOTAL KESELURUHAN RKAS BOSP TA 2027'
  );
  assert.ok(totalRow, 'Expected grand total row on Kertas Kerja RKAS 2027');
  assert.equal(totalRow[11], 250480000);
  assert.equal(Number(totalRow[12]) + Number(totalRow[13]), 250480000);

  const sheet2 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['Rekap 12 Komponen & 8 SNP'],
    { header: 1, defval: '' }
  );
  const compTotalRow = sheet2.find(
    (row) => Array.isArray(row) && row[0] === 'TOTAL'
  );
  assert.ok(compTotalRow);
  assert.equal(compTotalRow[2], 250480000);
  assert.equal(Number(compTotalRow[3]) + Number(compTotalRow[4]), 250480000);
});
