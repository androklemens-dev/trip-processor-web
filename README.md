# Otomasi Pendataan Perjalanan

Website untuk mengunggah file mentah `.csv` / `.xlsx` / `.xls` (atau menempel teks mentah) lalu otomatis menampilkan tabel Excel beserta ringkasan **Total Trip**, **Total Inbound**, **Total Outbound**, dan **Total Jumlah Barang**, dilengkapi integrasi **Ollama Cloud API**.

## Cara Deploy ke Vercel

1. Ekstrak folder `trip-processor-web` dan push ke repository GitHub baru.
2. Import repository tersebut di dashboard Vercel.
3. Buka **Settings -> Environment Variables**, lalu tambahkan:
   - `OLLAMA_API_KEY` = API key dari akun Ollama kamu
   - `OLLAMA_HOST` = `https://ollama.com`
   - `OLLAMA_MODEL` = model Ollama Cloud yang kamu gunakan (misalnya `gemma4:31b`)
4. Klik **Deploy**.

## Cara Jalan di Lokal

1. Salin `.env.example` menjadi `.env`, lalu isi `OLLAMA_API_KEY`.
2. Jalankan `vercel dev` di dalam folder `trip-processor-web`.
3. Buka alamat lokal yang ditampilkan di terminal.
