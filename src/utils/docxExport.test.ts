import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { Packer } from 'docx';
import { createDefaultAppState } from '../data/defaultData';
import {
  A4_HEIGHT_DXA,
  A4_LANDSCAPE_HEIGHT_DXA,
  A4_LANDSCAPE_WIDTH_DXA,
  A4_WIDTH_DXA,
  buildBundleWordDocument,
  buildSingleWordDocument,
  CONTENT_WIDTH_DXA,
  LANDSCAPE_CONTENT_WIDTH_DXA,
} from './docxExport';
import type { DocumentTabId } from '../types';

/**
 * Minimal ZIP reader (built-in node:zlib) to extract word/document.xml
 * directly from the generated .docx binary buffer for OOXML verification.
 */
function extractZipEntry(zipBuffer: Buffer, targetName: string): string {
  let offset = 0;
  while (offset + 30 <= zipBuffer.length) {
    const signature = zipBuffer.readUInt32LE(offset);
    if (signature !== 0x04034b50) break;

    const compressionMethod = zipBuffer.readUInt16LE(offset + 8);
    const compressedSize = zipBuffer.readUInt32LE(offset + 18);
    const fileNameLength = zipBuffer.readUInt16LE(offset + 26);
    const extraFieldLength = zipBuffer.readUInt16LE(offset + 28);

    const fileNameStart = offset + 30;
    const fileName = zipBuffer
      .subarray(fileNameStart, fileNameStart + fileNameLength)
      .toString('utf8');
    const dataStart = fileNameStart + fileNameLength + extraFieldLength;
    const dataEnd = dataStart + compressedSize;

    if (fileName === targetName) {
      const slice = zipBuffer.subarray(dataStart, dataEnd);
      if (compressionMethod === 0) return slice.toString('utf8');
      if (compressionMethod === 8) return inflateRawSync(slice).toString('utf8');
      throw new Error(`Unsupported ZIP compression method: ${compressionMethod}`);
    }

    offset = dataEnd;
  }
  throw new Error(`Entry "${targetName}" not found in .docx archive`);
}

// 1x1 transparent PNG bytes to verify ImageRun embedding in Kop Surat
const SAMPLE_CREST_PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64'
  )
);

const PORTRAIT_TABS: Array<
  Exclude<
    DocumentTabId,
    'rkas-2027' | 'kertas-kerja-arkas' | 'rkjm-2027-2030'
  >
> = [
  'undangan',
  'daftar-hadir',
  'notulen',
  'berita-acara',
  'rkt-2027',
];

for (const tab of PORTRAIT_TABS) {
  test(`docx export (${tab}) uses A4 portrait, double-line Kop Surat, and fixed DXA tables`, async () => {
    const state = createDefaultAppState();
    const doc = buildSingleWordDocument(state, tab, SAMPLE_CREST_PNG);
    const buffer = await Packer.toBuffer(doc);
    const xml = extractZipEntry(buffer, 'word/document.xml');

    // 1. Exact A4 Portrait paper size (11906 x 16838 twips)
    assert.match(
      xml,
      new RegExp(`<w:pgSz[^>]*w:w="${A4_WIDTH_DXA}"[^>]*w:h="${A4_HEIGHT_DXA}"`),
      `Missing A4 page size on ${tab}`
    );

    // 2. Kop Surat double border
    assert.match(
      xml,
      /<w:bottom[^>]*w:val="double"/,
      `Missing Kop Surat double border on ${tab}`
    );

    // 3. Fixed table layout and NO percentage widths anywhere
    assert.match(
      xml,
      /<w:tblLayout w:type="fixed"\/>/,
      `Missing fixed table layout on ${tab}`
    );
    assert.equal(
      xml.includes('w:type="pct"'),
      false,
      `Percentage table/cell width found on ${tab}; Microsoft Word requires DXA fixed widths`
    );

    // 4. Every tblGrid sums exactly to CONTENT_WIDTH_DXA (9922)
    const grids = [...xml.matchAll(/<w:tblGrid>(.*?)<\/w:tblGrid>/gs)];
    assert.ok(grids.length >= 2, `Expected at least 2 tables on ${tab}`);
    for (const grid of grids) {
      const colWidths = [...grid[1].matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map(
        (m) => Number(m[1])
      );
      const sum = colWidths.reduce((a, b) => a + b, 0);
      assert.equal(
        sum,
        CONTENT_WIDTH_DXA,
        `Table grid width sum ${sum} != ${CONTENT_WIDTH_DXA} on ${tab}`
      );
    }

    // 5. Embedded crest image present
    assert.match(xml, /<w:drawing>/, `Missing Kop Surat crest drawing on ${tab}`);
  });
}

test('docx export (rkas-2027) uses A4 Landscape, double-line Kop Surat, fixed DXA grids, and 4-party signatures', async () => {
  const state = createDefaultAppState();
  const doc = buildSingleWordDocument(state, 'rkas-2027', SAMPLE_CREST_PNG);
  const buffer = await Packer.toBuffer(doc);
  const xml = extractZipEntry(buffer, 'word/document.xml');

  assert.match(
    xml,
    new RegExp(
      `<w:pgSz[^>]*w:w="${A4_LANDSCAPE_WIDTH_DXA}"[^>]*w:h="${A4_LANDSCAPE_HEIGHT_DXA}"[^>]*w:orient="landscape"`
    ),
    'Missing A4 Landscape page size and orientation on rkas-2027'
  );

  assert.match(xml, /<w:bottom[^>]*w:val="double"/);
  assert.match(xml, /<w:tblLayout w:type="fixed"\/>/);
  assert.equal(xml.includes('w:type="pct"'), false);

  const grids = [...xml.matchAll(/<w:tblGrid>(.*?)<\/w:tblGrid>/gs)];
  assert.ok(grids.length >= 4, 'Expected Kop, Recap 12 Komponen, Recap 8 SNP, Rincian, and Signature tables');
  for (const grid of grids) {
    const colWidths = [...grid[1].matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map(
      (m) => Number(m[1])
    );
    const sum = colWidths.reduce((a, b) => a + b, 0);
    assert.equal(
      sum,
      LANDSCAPE_CONTENT_WIDTH_DXA,
      `Landscape table grid width sum ${sum} != ${LANDSCAPE_CONTENT_WIDTH_DXA}`
    );
  }

  assert.match(xml, /PENERIMA PERDANA/);
  assert.match(xml, /YWAM/);
  assert.match(xml, /Ketua Komite Sekolah/);
  assert.match(xml, /Kepala Sekolah/);
  assert.match(xml, /Bendahara BOSP/);
});

test('docx export (kertas-kerja-arkas) uses A4 Landscape, double-line Kop Surat, fixed DXA grids, and 12 monthly ARKAS 4.3.0 entries', async () => {
  const state = createDefaultAppState();
  const doc = buildSingleWordDocument(state, 'kertas-kerja-arkas', SAMPLE_CREST_PNG);
  const buffer = await Packer.toBuffer(doc);
  const xml = extractZipEntry(buffer, 'word/document.xml');

  assert.match(
    xml,
    new RegExp(
      `<w:pgSz[^>]*w:w="${A4_LANDSCAPE_WIDTH_DXA}"[^>]*w:h="${A4_LANDSCAPE_HEIGHT_DXA}"[^>]*w:orient="landscape"`
    ),
    'Missing A4 Landscape page size and orientation on kertas-kerja-arkas'
  );

  assert.match(xml, /<w:bottom[^>]*w:val="double"/);
  assert.match(xml, /<w:tblLayout w:type="fixed"\/>/);
  assert.equal(xml.includes('w:type="pct"'), false);

  const grids = [...xml.matchAll(/<w:tblGrid>(.*?)<\/w:tblGrid>/gs)];
  assert.ok(grids.length >= 4, 'Expected Kop, Meta, Monthly Summary, ARKAS Detail, and Signature tables');
  for (const grid of grids) {
    const colWidths = [...grid[1].matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map(
      (m) => Number(m[1])
    );
    const sum = colWidths.reduce((a, b) => a + b, 0);
    assert.equal(
      sum,
      LANDSCAPE_CONTENT_WIDTH_DXA,
      `Landscape table grid width sum ${sum} != ${LANDSCAPE_CONTENT_WIDTH_DXA}`
    );
  }

  assert.match(xml, /KERTAS KERJA BULANAN RKAS BOSP REGULER TA 2027/);
  assert.match(xml, /ARKAS 4\.3\.0/);
  assert.match(xml, /Rekening Belanja/);
  assert.match(xml, /JANUARI 2027/);
  assert.match(xml, /DESEMBER 2027/);
  assert.match(xml, /250\.480\.000/);
});

test('docx export (rkjm-2027-2030) uses A4 Landscape, double-line Kop Surat, fixed DXA grids, and KSP Generasi SIGAP + YWAM content', async () => {
  const state = createDefaultAppState();
  const doc = buildSingleWordDocument(state, 'rkjm-2027-2030', SAMPLE_CREST_PNG);
  const buffer = await Packer.toBuffer(doc);
  const xml = extractZipEntry(buffer, 'word/document.xml');

  assert.match(
    xml,
    new RegExp(
      `<w:pgSz[^>]*w:w="${A4_LANDSCAPE_WIDTH_DXA}"[^>]*w:h="${A4_LANDSCAPE_HEIGHT_DXA}"[^>]*w:orient="landscape"`
    ),
    'Missing A4 Landscape page size and orientation on rkjm-2027-2030'
  );

  assert.match(xml, /<w:bottom[^>]*w:val="double"/);
  assert.match(xml, /<w:tblLayout w:type="fixed"\/>/);
  assert.equal(xml.includes('w:type="pct"'), false);

  const grids = [...xml.matchAll(/<w:tblGrid>(.*?)<\/w:tblGrid>/gs)];
  assert.ok(grids.length >= 5, 'Expected Kop, Profil/Visi, SWOT, Roadmap, Finance, and Signature tables');
  for (const grid of grids) {
    const colWidths = [...grid[1].matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map(
      (m) => Number(m[1])
    );
    const sum = colWidths.reduce((a, b) => a + b, 0);
    assert.equal(
      sum,
      LANDSCAPE_CONTENT_WIDTH_DXA,
      `Landscape table grid width sum ${sum} != ${LANDSCAPE_CONTENT_WIDTH_DXA}`
    );
  }

  assert.match(xml, /RENCANA KERJA JANGKA MENENGAH/);
  assert.match(xml, /Generasi SIGAP/);
  assert.match(xml, /YWAM/);
  assert.match(xml, /Husin Chalid/);
  assert.match(xml, /Ai Kiki Rokibah/);
});

test('daftar-hadir docx uses alternating zig-zag signature alignment without leading spaces', async () => {
  const state = createDefaultAppState();
  const doc = buildSingleWordDocument(state, 'daftar-hadir', SAMPLE_CREST_PNG);
  const buffer = await Packer.toBuffer(doc);
  const xml = extractZipEntry(buffer, 'word/document.xml');

  assert.match(xml, /DAFTAR HADIR RAPAT PENETAPAN RKAS BOSP/);
  assert.match(xml, /<w:tblHeader\/>/);
  assert.match(xml, /<w:cantSplit\/>/);
  // Participant 1 odd (left), Participant 2 even (right)
  assert.match(xml, /1\. _________________/);
  assert.match(xml, /2\. _________________/);
  assert.equal(
    xml.includes('                       2.'),
    false,
    'Should not use leading spaces hack for even zig-zag signatures'
  );
});

test('bundle docx generates 4 separate A4 sections with nextPage section breaks', async () => {
  const state = createDefaultAppState();
  const doc = buildBundleWordDocument(state, SAMPLE_CREST_PNG);
  const buffer = await Packer.toBuffer(doc);
  const xml = extractZipEntry(buffer, 'word/document.xml');

  const pgSizes = [
    ...xml.matchAll(
      new RegExp(
        `<w:pgSz[^>]*w:w="${A4_WIDTH_DXA}"[^>]*w:h="${A4_HEIGHT_DXA}"`,
        'g'
      )
    ),
  ];
  assert.equal(pgSizes.length, 4, 'Expected 4 A4 sections in bundle');

  const nextPages = [...xml.matchAll(/<w:type w:val="nextPage"\/>/g)];
  assert.equal(nextPages.length, 3, 'Expected 3 nextPage section breaks between 4 docs');
});
