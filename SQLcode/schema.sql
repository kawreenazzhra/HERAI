-- Inisialisasi Database Study Buddy AI (PostgreSQL)

-- Hapus tabel jika sudah ada (Opsional, untuk reset)
-- DROP TABLE IF EXISTS message;
-- DROP TABLE IF EXISTS chat;
-- DROP TABLE IF EXISTS material;

-- 1. Tabel untuk menyimpan chat session
CREATE TABLE IF NOT EXISTS chat (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(255) DEFAULT 'Chat Baru',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel untuk menyimpan riwayat pesan chat
CREATE TABLE IF NOT EXISTS message (
  id BIGSERIAL PRIMARY KEY,
  chat_id BIGINT NOT NULL REFERENCES chat(id) ON DELETE CASCADE,
  role VARCHAR(10) NOT NULL CHECK (role IN ('user', 'ai')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel untuk RAG ringan materi Kurikulum Merdeka
CREATE TABLE IF NOT EXISTS material (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tambah index untuk optimasi query
CREATE INDEX IF NOT EXISTS idx_message_chat_id ON message(chat_id);
CREATE INDEX IF NOT EXISTS idx_material_title ON material(title);

-- Input contoh data materi Kurikulum Merdeka (RAG Ringan)
INSERT INTO material (title, content) VALUES
('Sistem Pencernaan Manusia (SD Kelas 5)', 'Sistem pencernaan manusia terdiri dari organ-organ seperti mulut, kerongkongan, lambung, usus halus, usus besar, dan anus. Mulut berfungsi menghancurkan makanan dengan gigi dan bantuan enzim amilase. Lambung menggunakan asam klorida (HCl) untuk memecah protein dan membunuh kuman. Usus halus menyerap sari-sari makanan, sedangkan usus besar menyerap air dari sisa makanan sebelum dikeluarkan lewat anus.')
ON CONFLICT DO NOTHING;

INSERT INTO material (title, content) VALUES
('Gaya dan Energi (SD Kelas 4)', 'Gaya adalah tarikan atau dorongan yang diberikan pada suatu benda. Gaya dapat mengubah arah, bentuk, atau kecepatan benda. Jenis-jenis gaya meliputi gaya otot, gaya gesek, gaya magnet, gaya gravitasi, dan gaya listrik. Energi adalah kemampuan untuk melakukan usaha. Energi tidak dapat diciptakan atau dimusnahkan, melainkan hanya dapat diubah dari satu bentuk ke bentuk lainnya (Hukum Kekekalan Energi).')
ON CONFLICT DO NOTHING;

INSERT INTO material (title, content) VALUES
('Aljabar Dasar (SMP Kelas 7)', 'Aljabar adalah cabang matematika yang menggunakan simbol-simbol (biasanya huruf seperti x, y, z) untuk mewakili bilangan atau variabel dalam rumus atau persamaan. Koefisien adalah angka di depan variabel (misal: 3 pada 3x). Variabel adalah huruf penampung nilai (misal: x). Konstanta adalah bilangan tetap tanpa variabel (misal: 5 pada 2x + 5). Penjumlahan dan pengurangan dalam aljabar hanya bisa dilakukan pada suku-suku yang sejenis (memiliki variabel dan pangkat yang sama).')
ON CONFLICT DO NOTHING;

INSERT INTO material (title, content) VALUES
('Fotosintesis (SMP Kelas 8)', 'Fotosintesis adalah proses pembentukan zat makanan (glukosa) oleh tumbuhan hijau dengan bantuan energi cahaya matahari. Persamaan reaksi fotosintesis adalah: 6 CO2 (Karbon Dioksida) + 6 H2O (Air) + Cahaya Matahari -> C6H12O6 (Glukosa) + 6 O2 (Oksigen). Proses ini terjadi di kloroplas, terutama pada sel mesofil daun yang mengandung banyak zat hijau daun (klorofil). Karbon dioksida masuk lewat stomata, dan air diserap dari tanah oleh akar.')
ON CONFLICT DO NOTHING;

INSERT INTO material (title, content) VALUES
('Sintesis Protein & Genetika (SMA Kelas 12)', 'Sintesis protein adalah proses pembentukan protein di dalam sel yang dikontrol oleh materi genetik (DNA dan RNA). Terdiri dari dua tahapan utama: 1) Transkripsi (proses penyalinan kode genetik DNA menjadi mRNA yang terjadi di dalam nukleus), dan 2) Translasi (proses penterjemahan kodon pada mRNA oleh tRNA menjadi rantai asam amino/polipeptida di ribosom). Kodon start yang memulai proses ini adalah AUG (Metionin), sedangkan kodon stop adalah UAA, UAG, dan UGA.')
ON CONFLICT DO NOTHING;
