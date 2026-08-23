-- seed_international.sql
-- Bilingual study materials for international curricula and SAT Prep

-- 1. SAT Prep: Math Shortcuts & Strategies
INSERT INTO material (title, content) VALUES (
  'SAT Math: Quadratic Equations Shortcuts',
  'Topic: Quadratic Equations & Sum/Product of Roots
For the Digital SAT Math section, you need to solve quadratic equations in seconds.
Here are the essential shortcuts:
1. Standard Form: y = ax^2 + bx + c
2. Sum of Roots (Jumlah Akar-Akar):
   x1 + x2 = -b / a
   Example: For 3x^2 - 12x + 5 = 0, the sum of roots is -(-12)/3 = 4.
3. Product of Roots (Hasil Kali Akar-Akar):
   x1 * x2 = c / a
   Example: For 3x^2 - 12x + 5 = 0, the product of roots is 5/3.
4. Vertex (Titik Puncak):
   The x-coordinate of the vertex (h) is always: h = -b / (2a)
   To find the y-coordinate of the vertex (k), plug h back into the equation: k = f(h).

Bilingual Explanation:
Dalam ujian SAT Math, jangan selalu menggunakan rumus ABC/kuadratik yang panjang. Jika ditanya jumlah akar-akar (sum of roots), gunakan rumus -b/a. Jika ditanya hasil kali akar-akar (product of roots), gunakan c/a. Ini menghemat waktu Anda hingga 40 detik per soal!'
);

-- 2. Cambridge A-Level Physics: Newton's Laws of Motion
INSERT INTO material (title, content) VALUES (
  'Cambridge A-Level Physics: Newton''s Laws of Motion',
  'Topic: Dynamics & Forces (Newton''s Laws)
This summary aligns with the Cambridge A-Level Physics (9702) syllabus.
1. Newton''s First Law (Inertia / Kelembaman):
   An object remains at rest or travels at a constant velocity unless acted upon by a resultant force.
   (Benda tetap diam atau bergerak konstan jika total gaya = 0).
2. Newton''s Second Law (F = ma):
   The rate of change of momentum of an object is directly proportional to the resultant force and takes place in the direction of the force.
   F = dp / dt. If mass is constant: F = ma.
   (Gaya rata-rata adalah laju perubahan momentum. Jika massa konstan, F = m * a).
3. Newton''s Third Law (Action-Reaction / Aksi-Reaksi):
   If body A exerts a force on body B, body B exerts an equal and opposite force on body A.
   These forces must be of the same type, equal in magnitude, opposite in direction, and act on different bodies.
   (Gaya aksi-reaksi besarnya sama, arahnya berlawanan, jenisnya sama, dan bekerja pada benda berbeda).

Bilingual Explanation:
Hati-hati dengan hukum ketiga Newton! Gaya aksi-reaksi tidak bekerja pada satu benda yang sama, melainkan pada dua benda yang berbeda. Contoh: Gaya gravitasi bumi menarik apel ke bawah (aksi), dan gaya gravitasi apel menarik bumi ke atas (reaksi).'
);

-- 3. IB Biology: Cell Theory & Structure
INSERT INTO material (title, content) VALUES (
  'IB Biology: Cell Theory Principles',
  'Topic: Cell Biology (IB Diploma Biology subtopic 1.1)
The cell theory states three core principles:
1. All living organisms are composed of one or more cells.
   (Semua makhluk hidup terdiri dari satu atau lebih sel).
2. Cells are the smallest unit of life.
   (Sel adalah unit kehidupan terkecil).
   - Organelles cannot survive alone. (Organel tidak bisa hidup sendiri).
3. Cells arise from pre-existing cells.
   (Sel baru terbentuk dari pembelahan sel yang sudah ada sebelumnya).
   - Louis Pasteur experiment disproved spontaneous generation. (Eksperimen Louis Pasteur membuktikan bahwa kehidupan tidak muncul begitu saja).

Exceptions to Cell Theory (Pengecualian Teori Sel):
- Striated muscle fibers: long cells with multiple nuclei. (Serabut otot bergaris: selnya panjang dan memiliki banyak inti).
- Giant algae: very large unicellular organisms. (Ganggang raksasa: sel tunggal yang berukuran sangat besar, hingga 10 cm).
- Aseptate fungi hyphae: long undivided tube-like structures. (Hifa jamur aseptat: struktur tabung panjang tanpa sekat).

Bilingual Explanation:
Ingat tiga pengecualian teori sel ini karena sering keluar di Paper 1 IB Biology! Otot bergaris, ganggang raksasa, dan hifa aseptat menentang aturan standar bahwa satu sel selalu berukuran kecil dan berinti tunggal.'
);

-- 4. SAT Writing & Language: Subject-Verb Agreement Rules
INSERT INTO material (title, content) VALUES (
  'SAT Writing: Subject-Verb Agreement',
  'Topic: English Grammar - Subject-Verb Agreement
The SAT Writing section tests subject-verb agreement heavily.
Rules:
1. Singular subjects take singular verbs, plural subjects take plural verbs.
2. Intervening Phrases (Distractors):
   Prepositional phrases (e.g., "along with", "as well as", "together with", "in addition to") do NOT change the subject number.
   Example: "The teacher, along with her students, IS going to the library."
   (Teacher is singular, so we use IS, not ARE).
3. Pronouns:
   - "Each", "everyone", "everybody", "anyone", "anybody", "someone", "somebody", "nobody" are always SINGULAR.
     Example: "Each of the books is read." (NOT: "are read").
   - "Both", "few", "many", "several" are always PLURAL.
     Example: "Many of the candidates are qualified."

Bilingual Explanation:
Pada ujian SAT Writing, coret kata-kata distractor (seperti prepositional phrases di antara koma) untuk menemukan subjek asli kalimat dengan cepat. Ingat kata "each" selalu tunggal, meskipun diikuti oleh kata benda jamak (each of the students is... bukan are).'
);
