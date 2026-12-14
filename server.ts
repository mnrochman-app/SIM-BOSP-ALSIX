import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia di lingkungan server. Silakan periksa panel Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/gemini/formulate-notulen', async (req, res) => {
    try {
      const { agendaTitle, roughPoints, raporContext, sisaDanaContext, schoolName } = req.body ?? {};
      if (!roughPoints || typeof roughPoints !== 'string') {
        res.status(400).json({ error: 'Poin-poin usulan guru wajib diisi.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Anda adalah sekretaris/notulis rapat resmi sekolah di Indonesia (${schoolName || 'SMP Islam Al Azhar 6 Bekasi'}) yang menyusun Notulen Rapat Penetapan RKAS BOSP TA 2027 sesuai Permendikdasmen Juknis BOSP 2026/2027, Perencanaan Berbasis Data (PBD) Rapor Pendidikan, dan ARKAS 4.

Agenda Rapat: ${agendaTitle || 'Pembahasan dan Penetapan RKAS BOSP TA 2027'}
Data Konteks Rapor Pendidikan: ${raporContext || 'Tidak dilampirkan'}
Data Sisa Dana BOSP TA 2026: ${sisaDanaContext || 'Tidak dilampirkan'}

Poin-poin singkat usulan peserta rapat:
${roughPoints}

Ubah poin-poin tersebut menjadi 3 blok notulen resmi dengan bahasa Indonesia baku tata naskah dinas pendidikan yang terukur, akuntabel, dan siap diperiksa pengawas/auditor:
1. dataBlock: Ringkasan angka capaian Rapor Pendidikan dan/atau pagu & sisa dana BOSP 2026 yang menjadi dasar pembahasan.
2. usulanBlock: Rincian usulan program/kegiatan beserta justifikasi kebutuhan PBD dan komponen BOSP yang diusulkan peserta rapat.
3. keputusanBlock: Kalimat keputusan rapat yang tegas, terukur (memuat sasaran/volume/nominal atau mekanisme pengesahan ARKAS 4), dan disepakati forum.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah ahli tata naskah dinas pendidikan dan regulasi Dana BOSP Kemendikdasmen serta ARKAS 4. Kembalikan JSON valid sesuai skema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dataBlock: { type: Type.STRING },
              usulanBlock: { type: Type.STRING },
              keputusanBlock: { type: Type.STRING },
            },
            required: ['dataBlock', 'usulanBlock', 'keputusanBlock'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Gemini formulate-notulen error:', error);
      const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan Gemini.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/formulate-rkas', async (req, res) => {
    try {
      const { roughIdea, schoolStatus } = req.body ?? {};
      if (!roughIdea || typeof roughIdea !== 'string') {
        res.status(400).json({ error: 'Deskripsi ide usulan belanja wajib diisi.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Anda adalah konsultan perencanaan RKAS BOSP & ARKAS 4 untuk sekolah ${schoolStatus || 'Swasta (SMP Islam Al Azhar 6 Bekasi)'}.
Ubahlah usulan singkat guru/tendik berikut menjadi rincian usulan RKAS BOSP TA 2027 yang formal, akuntabel, dan patuh Juknis BOSP terbaru:

Usulan singkat:
"${roughIdea}"

Pilih indikatorPBD yang paling relevan dari daftar persis berikut:
- Literasi
- Numerasi
- Karakter
- Iklim Keamanan
- Iklim Kebinekaan
- Kualitas Pembelajaran

Pilih kategoriBelanja yang paling tepat dari daftar persis berikut:
- Honorarium Non-ASN
- Buku Teks/Nonteks
- Pemeliharaan Sarpras & Asesmen
- Operasional & Pembelajaran

Pilih nomor komponenBOSPId (1 sampai 12) sesuai 12 Komponen Penggunaan Dana BOSP Reguler dan snpCode (SNP-1 sampai SNP-8) sesuai 8 SNP.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Kembalikan JSON terstruktur untuk entri RKAS BOSP 2027 yang formal dan patuh Permendikdasmen Juknis BOSP.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              program: { type: Type.STRING },
              uraian: { type: Type.STRING },
              indikatorPBD: { type: Type.STRING },
              snpCode: { type: Type.STRING },
              komponenBOSPId: { type: Type.INTEGER },
              kategoriBelanja: { type: Type.STRING },
              satuan: { type: Type.STRING },
              catatanJuknis: { type: Type.STRING },
            },
            required: [
              'program',
              'uraian',
              'indikatorPBD',
              'snpCode',
              'komponenBOSPId',
              'kategoriBelanja',
              'satuan',
              'catatanJuknis',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Gemini formulate-rkas error:', error);
      const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan Gemini.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/audit-juknis', async (req, res) => {
    try {
      const { summaryText } = req.body ?? {};
      if (!summaryText || typeof summaryText !== 'string') {
        res.status(400).json({ error: 'Ringkasan data RKAS tidak lengkap.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Lakukan telaah kepatuhan Juknis BOSP TA 2026/2027 dan kesiapan pengesahan ARKAS 4 untuk Dinas Pendidikan Kota Bekasi berdasarkan ringkasan RKAS berikut:

${summaryText}

Berikan evaluasi terstruktur dalam JSON meliputi:
- ringkasanEksekutif: 2-3 kalimat penilaian keseluruhan.
- kekuatanPBD: poin keselarasan dengan Rapor Pendidikan dan tata kelola.
- potensiTemuan: potensi catatan pengawas/auditor (jika ada, misalnya proporsi honorarium, buku, pemeliharaan, sisa dana 2026, atau pemisahan tugas).
- rekomendasiTindakan: langkah konkret perbaikan sebelum rapat penetapan atau input ARKAS 4.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah Auditor/Pengawas Sekolah Pembina BOSP yang objektif dan memahami Permendikdasmen Juknis BOSP terbaru untuk sekolah swasta.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ringkasanEksekutif: { type: Type.STRING },
              kekuatanPBD: { type: Type.ARRAY, items: { type: Type.STRING } },
              potensiTemuan: { type: Type.ARRAY, items: { type: Type.STRING } },
              rekomendasiTindakan: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'ringkasanEksekutif',
              'kekuatanPBD',
              'potensiTemuan',
              'rekomendasiTindakan',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Gemini audit-juknis error:', error);
      const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan Gemini.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIM-BOSP ALSIX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
