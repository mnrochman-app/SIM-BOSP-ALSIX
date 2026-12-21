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
    'Kertas Kerja Bulanan ARKAS',
    'Matriks Penyaluran 12 Bulan',
    'RKT TA 2027',
    'RKJM 2027-2030',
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
  assert.equal(Number(totalRow[12]), 115730000);
  assert.equal(Number(totalRow[13]), 134750000);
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
  assert.equal(Number(compTotalRow[3]), Number(totalRow[12]));
  assert.equal(Number(compTotalRow[4]), Number(totalRow[13]));
  assert.equal(Number(compTotalRow[3]) + Number(compTotalRow[4]), 250480000);

  const sheet3 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['Kertas Kerja Bulanan ARKAS'],
    { header: 1, defval: '' }
  );
  const arkasGrandTotalRow = sheet3.find(
    (row) => Array.isArray(row) && row[6] === 'TOTAL KESELURUHAN PENYALURAN 12 BULAN'
  );
  assert.ok(arkasGrandTotalRow, 'Expected grand total row on Kertas Kerja Bulanan ARKAS');
  assert.equal(arkasGrandTotalRow[10], 250480000);

  const sheet4 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['Matriks Penyaluran 12 Bulan'],
    { header: 1, defval: '' }
  );
  const matrixTotalRow = sheet4.find(
    (row) => Array.isArray(row) && row[2] === 'TOTAL PENYALURAN PER BULAN (RP)'
  );
  assert.ok(matrixTotalRow, 'Expected monthly matrix total row');
  const t1Sum = Number(matrixTotalRow[15]);
  const t2Sum = Number(matrixTotalRow[16]);
  const totalMatrix = Number(matrixTotalRow[17]);
  assert.equal(t1Sum, Number(totalRow[12]), 'Sheet 1 T1 must equal Sheet 4 Matriks T1');
  assert.equal(t2Sum, Number(totalRow[13]), 'Sheet 1 T2 must equal Sheet 4 Matriks T2');
  assert.ok(t1Sum <= 125240000, `Tahap 1 ${t1Sum} must stay <= 50% cap 125240000`);
  assert.equal(t1Sum + t2Sum, 250480000);
  assert.equal(totalMatrix, 250480000);

  const sheet5 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['RKT TA 2027'],
    { header: 1, defval: '' }
  );
  const rktTotalRow = sheet5.find(
    (row) => Array.isArray(row) && row[0] === 'TOTAL'
  );
  assert.ok(rktTotalRow, 'Expected TOTAL row on RKT TA 2027');
  assert.equal(rktTotalRow[7], 250480000);
  assert.equal(rktTotalRow[8], 460000000);
  assert.equal(rktTotalRow[9], 710480000);

  const sheet6 = XLSX.utils.sheet_to_json<unknown[]>(
    wb.Sheets['RKJM 2027-2030'],
    { header: 1, defval: '' }
  );
  const rkjmTotalRow = sheet6.find(
    (row) => Array.isArray(row) && row[0] === 'TOTAL'
  );
  assert.ok(rkjmTotalRow, 'Expected TOTAL row on RKJM 2027-2030');
  assert.equal(rkjmTotalRow[7], 250480000);
  assert.equal(rkjmTotalRow[11], 2095000000);
  assert.equal(rkjmTotalRow[12], 3110980000);
});
