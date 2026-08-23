# 🎓 StudyBuddy — AI-Powered Learning Assistant

> **AIX Software Development Bootcamp — Team 4**  
> Mendukung **Sustainable Development Goal #4: Quality Education**

StudyBuddy adalah platform belajar berbasis AI generasi terbaru yang menggabungkan **Flashcard 3D**, **Kuis Lisan & Pilihan Ganda bertenaga AI**, dan **Chatbot Tutor Pintar** dalam satu aplikasi web yang elegan. Materi belajar dapat diunggah langsung dalam bentuk **PDF atau teks**, dan AI akan secara otomatis mengekstrak isinya untuk membuat soal dan kartu hafalan yang relevan.

---

## 🧑‍💻 Tim

| **Nama**                   | **Role**              |
|----------------------------|-----------------------|
| Muhammad Alvin Ababil      | Project Manager       |
| Kemas M Aryadary Rasyad    | Front End Technical   |
| Karina Azzahra             | Front End UI/UX       |
| M Rafli Adhan S            | Back End              |

---

## 🚀 Fitur Utama

- **🤖 AI Chatbot Tutor** — Chatbot interaktif yang menjawab pertanyaan, menjelaskan konsep, dan menyesuaikan gaya bahasa dengan tingkat pendidikan pengguna (SD hingga Universitas). Didukung oleh Google Gemini 2.0 Flash.
- **✨ AI Flashcard 3D** — Upload PDF atau teks, dan AI akan otomatis mengekstrak 5–10 istilah kunci beserta definisinya menjadi kartu hafalan interaktif dengan animasi flip 3D. Lacak kartu yang "Sudah Menguasai" vs "Masih Belajar".
- **🏆 Practice Quiz (Lisan & MCQ)** — Uji pemahaman dengan dua mode: kuis lisan berbasis suara (Speech-to-Text) dan kuis pilihan ganda bergaya Quizizz dengan timer 20 detik. Jawaban dievaluasi oleh model AI yang telah di-*fine-tune* khusus melalui Google Vertex AI.
- **📊 Progress Dashboard** — Dasbor visual yang menampilkan persentase penguasaan setiap materi, riwayat skor kuis, dan umpan balik AI per sesi belajar.
- **📚 Pustaka Materi (RAG)** — Unggah dokumen PDF atau teks. AI menggunakan konten dokumen tersebut sebagai konteks eksklusif (Retrieval-Augmented Generation) saat membuat soal dan flashcard, sehingga pertanyaan selalu relevan dengan buku Anda.
- **📆 Google Calendar Integration** — Jadwalkan sesi belajar langsung ke Google Calendar dari dalam aplikasi.
- **🌐 Bilingual (Indonesia & English)** — Antarmuka dan respons AI tersedia dalam Bahasa Indonesia dan Inggris.

---

## 🛠 Tech Stack

**Frontend:**
- [Next.js 15](https://nextjs.org/) (App Router + Turbopack)
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/) + [ShadCN](https://ui.shadcn.com/)
- [Zustand](https://zustand-demo.pmnd.rs/) (State Management)
- Custom 3D CSS Animations (Flashcard Flip)

**Backend & AI:**
- [Google Gemini 2.0 Flash](https://ai.google.dev/) (AI Chat, Flashcard & Quiz Generation)
- [Google Vertex AI](https://cloud.google.com/vertex-ai) (Fine-Tuned Evaluation Model)
- [google-auth-library](https://github.com/googleapis/google-auth-library-nodejs) (Vertex AI Authentication)
- Next.js Serverless API Routes
- [pdf-parse](https://www.npmjs.com/package/pdf-parse) + [mammoth](https://www.npmjs.com/package/mammoth) (PDF & DOCX Parsing)

**Database:**
- [PostgreSQL](https://www.postgresql.org/) (via `pg` driver)
- [Neon](https://neon.tech/) (Cloud Database — Production)

**Deployment:**
- [Vercel](https://vercel.com/) (CI/CD Pipeline — Production)

---

## ⚙️ Cara Menjalankan Secara Lokal

### 1. Clone Repository

```bash
git clone https://github.com/kawreenazzhra/HERAI.git
cd HERAI/studybuddy
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Setup Environment Variables

Buat file `.env.local` di dalam folder `studybuddy/` dan isi dengan variabel berikut:

```env
# Gemini AI
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash

# (Opsional) Fine-Tuned Model via Vertex AI
GEMINI_TUNED_MODEL=projects/YOUR_PROJECT/locations/us-central1/endpoints/YOUR_ENDPOINT
GCP_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GCP_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GCP_LOCATION=us-central1

# PostgreSQL Database
DATABASE_URL=postgresql://user:password@host/dbname
```

### 4. Setup Database

Jalankan SQL schema berikut ke dalam database PostgreSQL Anda (gunakan Neon SQL Editor, TablePlus, atau psql):

```bash
# File schema tersedia di:
SQLcode/schema.sql
```

### 5. Jalankan Server Development

```bash
pnpm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser Anda.

---

## 🌐 Live Demo

👉 **[https://herai.vercel.app](https://herai.vercel.app)** *(Ganti dengan URL Vercel Anda)*

---

## 📁 Struktur Proyek

```
HERAI/
├── SQLcode/
│   ├── schema.sql              # Skema database PostgreSQL
│   └── seed_international.sql  # Data awal (opsional)
└── studybuddy/
    ├── src/
    │   ├── app/
    │   │   ├── api/
    │   │   │   ├── auth/         # Login, Register, Preferences
    │   │   │   ├── chat/         # Gemini Chatbot & Gemini Quiz API
    │   │   │   └── material/     # Upload, Flashcards, Progress API
    │   │   ├── page.tsx          # Halaman utama (Dashboard + Chat + Quiz)
    │   │   ├── login/            # Halaman Login
    │   │   ├── register/         # Halaman Registrasi
    │   │   └── setup/            # Halaman Setup Profil
    │   ├── components/
    │   │   ├── AudioQuiz.tsx     # Komponen Practice Quiz (Lisan & MCQ)
    │   │   └── FlashcardMode.tsx # Komponen Flashcard 3D
    │   └── lib/
    │       └── db.ts             # Koneksi database PostgreSQL
    └── package.json
```

---

## 📋 Requirements

- **Node.js** v18 atau lebih baru
- **pnpm** v8 atau lebih baru (`npm install -g pnpm`)
- **PostgreSQL** (lokal atau cloud via [Neon](https://neon.tech/))
- **Google Gemini API Key** ([Dapatkan di sini](https://aistudio.google.com/))

---

## 📄 Lisensi

Proyek ini dibuat untuk keperluan **AIX Software Development Bootcamp** dan bersifat edukatif.
