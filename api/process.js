// api/process.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Hanya menerima metode POST' });
  }

  const apiKey = process.env.OLLAMA_API_KEY;
  const host = (process.env.OLLAMA_HOST || 'https://ollama.com').replace(/\/$/, '');
  const model = process.env.OLLAMA_MODEL || 'gemma4:31b';

  if (!apiKey) {
    return res.status(500).json({ error: 'OLLAMA_API_KEY belum diatur di Environment Variables.' });
  }

  try {
    const { mode = 'analyze', summary, sampleRows, rawText } = req.body || {};
    if (mode !== 'extract' && mode !== 'analyze') {
      return res.status(400).json({ error: 'Mode harus extract atau analyze.' });
    }

    let messages = [];

    if (mode === 'extract') {
      if (typeof rawText !== 'string' || !rawText.trim()) {
        return res.status(400).json({ error: 'rawText wajib diisi untuk mode extract.' });
      }
      messages = [
        {
          role: 'system',
          content:
            'Kamu adalah asisten ekstraksi data logistik. Ubah teks mentah menjadi JSON murni tanpa penjelasan dan tanpa markdown backticks. ' +
            'Gunakan format persis: {"rows":[{"LH Trip Number":"","LH Trip Name":"","Station Name":"","Vehicle Type":"","Vehicle Plate Number":"","Driver":"","Actual Arrival Time":"","Unsealed time":"","Inbound(TO)":0,"Outbound(TO)":0,"Jumlah Barang":0}]}. ' +
            'Pastikan Inbound(TO), Outbound(TO), dan Jumlah Barang berupa angka (default 0 jika tidak ada). Jika Jumlah Barang tidak disebut, isi dengan Inbound(TO) + Outbound(TO).'
        },
        {
          role: 'user',
          content: `Ekstrak data perjalanan dari teks berikut:\n\n${rawText.slice(0, 15000)}`
        }
      ];
    } else {
      if (sampleRows !== undefined && !Array.isArray(sampleRows)) {
        return res.status(400).json({ error: 'sampleRows harus berupa array.' });
      }
      messages = [
        {
          role: 'system',
          content:
            'Kamu adalah analis operasional logistik. Berikan ringkasan singkat, padat, dan praktis dalam bahasa Indonesia tentang data perjalanan, perbandingan Inbound vs Outbound, jumlah barang, serta potensi anomali (trip tanpa unsealed time, muatan 0, atau kendaraan paling dominan). Maksimal 5 poin.'
        },
        {
          role: 'user',
          content: `Ringkasan data:\n${JSON.stringify(summary ?? {}, null, 2)}\n\nSampel 15 baris pertama:\n${JSON.stringify((sampleRows || []).slice(0, 15), null, 2)}`
        }
      ];
    }

    const ollamaRes = await fetch(`${host}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        stream: false
      })
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return res.status(ollamaRes.status).json({
        error: `Ollama API error (${ollamaRes.status})`,
        detail: errText.slice(0, 500)
      });
    }

    const data = await ollamaRes.json();
    const content = data?.message?.content || '';

    if (mode === 'extract') {
      const cleaned = content
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      let parsed;
      try {
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          const match = cleaned.match(/\{[\s\S]*\}/);
          if (!match) throw new Error('Respons AI bukan JSON valid.');
          parsed = JSON.parse(match[0]);
        }
      } catch {
        return res.status(422).json({ error: 'Respons AI bukan JSON valid.', raw: cleaned.slice(0, 500) });
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.rows)) {
        return res.status(422).json({ error: 'Respons AI tidak memiliki daftar rows yang valid.' });
      }
      return res.status(200).json({ rows: parsed.rows });
    }

    return res.status(200).json({ insight: content });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan server.' });
  }
}
