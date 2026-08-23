"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Headphones, 
  Type, 
  Hand, 
  LayoutGrid, 
  Volume2, 
  HelpCircle,
  Sparkles,
  Settings
} from "lucide-react";

export default function SetupPage() {
  const router = useRouter();

  // Accessibility & Audio States
  const [textSize, setTextSize] = useState<"normal" | "large" | "extra-large">("normal");
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [audioLearning, setAudioLearning] = useState(true);
  const [autoRead, setAutoRead] = useState(false);
  const [speechRate, setSpeechRate] = useState("1x"); // 0.75x, 1x, 1.5x
  const [learningStyle, setLearningStyle] = useState("kombinasi"); // audio, teks, interaktif, kombinasi
  const [educationLevel, setEducationLevel] = useState("IGCSE");

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (res.ok && !data.loggedIn) {
          router.push("/login");
        } else if (res.ok && data.loggedIn) {
          if (data.user && data.user.educationLevel) {
            setEducationLevel(data.user.educationLevel);
          }
          if (data.preferences) {
            const p = data.preferences;
            if (p.textSize) setTextSize(p.textSize);
            if (p.highContrast !== undefined) setHighContrast(p.highContrast);
            if (p.reducedMotion !== undefined) setReducedMotion(p.reducedMotion);
            if (p.audioLearning !== undefined) setAudioLearning(p.audioLearning);
            if (p.autoRead !== undefined) setAutoRead(p.autoRead);
            if (p.speechRate) setSpeechRate(p.speechRate);
            if (p.learningStyle) setLearningStyle(p.learningStyle);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setChecking(false);
      }
    };
    checkAuth();
  }, [router]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textSize,
          highContrast,
          reducedMotion,
          audioLearning,
          autoRead,
          speechRate,
          learningStyle,
          educationLevel
        })
      });

      if (res.ok) {
        // Simpan preferensi di localStorage untuk langsung merubah tema/UI client-side
        localStorage.setItem("textSize", textSize);
        localStorage.setItem("highContrast", highContrast.toString());
        localStorage.setItem("reducedMotion", reducedMotion.toString());
        localStorage.setItem("audioLearning", audioLearning.toString());
        localStorage.setItem("autoRead", autoRead.toString());
        localStorage.setItem("speechRate", speechRate);
        localStorage.setItem("learningStyle", learningStyle);
        localStorage.setItem("educationLevel", educationLevel);

        // Terapkan high-contrast secara global jika terpilih
        if (highContrast) {
          document.documentElement.classList.add("high-contrast");
        } else {
          document.documentElement.classList.remove("high-contrast");
        }

        router.push("/");
      } else {
        alert("Gagal menyimpan preferensi. Mengalihkan ke dashboard...");
        router.push("/");
      }
    } catch (err) {
      console.error(err);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    router.push("/");
  };

  if (checking) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#FAF8FF] dark:bg-slate-950">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-start p-6 md:p-12 bg-gradient-to-b from-[#FAF8FF] to-[#FAF8FF] dark:from-slate-950 dark:to-slate-900 overflow-y-auto">
      
      {/* Container Utama */}
      <div className="w-full max-w-[960px] flex flex-col gap-8">
        
        {/* Header Section */}
        <div className="flex flex-col gap-2">
          <h1 className="font-extrabold text-3xl tracking-tight text-[#131B2E] dark:text-white font-sans flex items-center gap-2">
            <Settings className="w-8 h-8 text-blue-600 animate-spin-slow" />
            Personalisasikan Gaya Belajar & Tutor AI Anda
          </h1>
          <p className="text-base text-[#434655] dark:text-slate-400 font-medium">
            Pilih preferensi suara, pembacaan otomatis, dan gaya belajar untuk mempermudah persiapan Cambridge & SAT Prep Anda.
          </p>
        </div>

        {/* Bento Grid: Preferences Containers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Sisi Kiri: Fokus Belajar & Audio */}
          <div className="flex flex-col gap-6">
            
            {/* Card Fokus Pembelajaran */}
            <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
              <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-500" />
                Fokus Pembelajaran / Kurikulum
              </h2>
              <p className="text-xs text-[#434655] dark:text-slate-400">
                Pilih jenjang kurikulum internasional atau tipe tes untuk memandu tutor AI Anda.
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "IGCSE", label: "Cambridge IGCSE", desc: "Secondary Level" },
                  { id: "A-Levels", label: "Cambridge A-Levels", desc: "Pre-University" },
                  { id: "IB Diploma", label: "IB Diploma", desc: "International Baccalaureate" },
                  { id: "SAT Prep", label: "SAT Prep Focus", desc: "College Admissions" }
                ].map((item) => {
                  const isActive = educationLevel === item.id || (educationLevel === "SD" && item.id === "IGCSE") || (educationLevel === "SMP" && item.id === "A-Levels") || (educationLevel === "SMA" && item.id === "IB Diploma") || (educationLevel === "Kuliah" && item.id === "SAT Prep");
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEducationLevel(item.id)}
                      className={`p-3.5 border rounded-xl flex flex-col items-start gap-1 transition-all text-left ${
                        isActive
                          ? "bg-[#DBE1FF] border-[#2563EB] text-[#00174B] font-extrabold"
                          : "bg-[#F2F3FF] dark:bg-slate-800 hover:bg-[#E2E5FF] dark:hover:bg-slate-700 border-[#C3C6D7] dark:border-slate-700 text-[#434655] dark:text-slate-350"
                      }`}
                    >
                      <span className="text-xs font-bold">{item.label}</span>
                      <span className="text-[10px] opacity-75 font-medium">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sisi Kiri: Audio & Suara */}
            <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2 mb-4">
                  <Volume2 className="w-5 h-5 text-blue-500" />
                  Audio & Suara
                </h2>

                <div className="flex flex-col gap-4">
                  {/* Audio Learning */}
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                        Audio Learning
                      </span>
                      <span className="text-xs text-[#434655] dark:text-slate-400">
                        Gunakan suara untuk mendengarkan materi dan penjelasan dari AI.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAudioLearning(!audioLearning)}
                      className={`w-12 h-6 rounded-full relative transition-all outline-none ${
                        audioLearning ? "bg-blue-600" : "bg-[#DAE2FD] dark:bg-slate-850"
                      }`}
                      aria-checked={audioLearning}
                      role="switch"
                    >
                      <span className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-all ${
                        audioLearning ? "right-0.5" : "left-0.5"
                      } border border-[#C3C6D7]`} />
                    </button>
                  </div>

                  {/* Pembacaan Otomatis */}
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                        Pembacaan Otomatis
                      </span>
                      <span className="text-xs text-[#434655] dark:text-slate-400">
                        Materi pelajaran baru otomatis dibacakan secara instan saat dibuka.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoRead(!autoRead)}
                      className={`w-12 h-6 rounded-full relative transition-all outline-none ${
                        autoRead ? "bg-blue-600" : "bg-[#DAE2FD] dark:bg-slate-850"
                      }`}
                      aria-checked={autoRead}
                      role="switch"
                    >
                      <span className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-all ${
                        autoRead ? "right-0.5" : "left-0.5"
                      } border border-[#C3C6D7]`} />
                    </button>
                  </div>

                  {/* Kecepatan Suara */}
                  <div className="flex flex-col gap-2 pt-2">
                    <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                      Kecepatan Suara
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {["0.75x", "1x", "1.5x"].map((rate) => {
                        const isActive = speechRate === rate;
                        return (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => setSpeechRate(rate)}
                            className={`py-2 px-3 border rounded-xl text-center text-xs font-bold transition-all ${
                              isActive
                                ? "bg-[#DBE1FF] border-[#2563EB] text-[#00174B]"
                                : "bg-[#F2F3FF] dark:bg-slate-800 border-[#C3C6D7] dark:border-slate-700 text-[#434655] dark:text-slate-350"
                            }`}
                          >
                            {rate === "1x" ? "1x (Normal)" : rate}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Sisi Kanan: Gaya Belajar & Fine-Tuning */}
          <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-col gap-1 mb-4">
                <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2">
                  Gaya Belajar Pilihan
                </h2>
                <p className="text-xs text-[#434655] dark:text-slate-400">
                  Pilih tipe penyajian materi yang paling nyaman untuk Anda serap.
                </p>
              </div>

              {/* Grid 4 Pilihan Bento Style */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  { id: "audio", label: "Audio Only", icon: Headphones },
                  { id: "teks", label: "Text Only", icon: Type },
                  { id: "interaktif", label: "Interaktif / Suara", icon: Hand },
                  { id: "kombinasi", label: "Kombinasi (Semua)", icon: LayoutGrid }
                ].map((style) => {
                  const isActive = learningStyle === style.id;
                  const Icon = style.icon;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setLearningStyle(style.id)}
                      className={`p-4 border rounded-xl flex flex-col items-center justify-center gap-3 transition-all ${
                        isActive
                          ? "bg-[#DBE1FF] border-[#2563EB] text-[#00174B] font-bold"
                          : "bg-[#F2F3FF] dark:bg-slate-800 hover:bg-[#E2E5FF] dark:hover:bg-slate-700 border-[#C3C6D7] dark:border-slate-700 text-[#434655] dark:text-slate-350"
                      }`}
                      aria-pressed={isActive}
                    >
                      <Icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      <span className="text-xs font-bold">{style.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Fine-Tuning Info Box */}
              <div className="p-4 border border-blue-100 dark:border-slate-800 bg-[#FAF8FF] dark:bg-slate-900/30 rounded-2xl flex flex-col gap-2">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-extrabold text-xs">
                  <Sparkles className="w-4 h-4 text-blue-500 animate-pulse" />
                  <span>Integrasi Model Hasil Fine-Tuning</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Aplikasi ini dikonfigurasi untuk memanggil model khusus via variabel <strong>GEMINI_MODEL</strong> di server environment. Untuk menggunakan model tuning tim Anda:
                </p>
                <ol className="list-decimal pl-4 text-[10px] text-slate-500 dark:text-slate-450 space-y-1">
                  <li>Latih data soal-jawab di <strong>Google AI Studio (aistudio.google.com)</strong>.</li>
                  <li>Salin ID Model yang selesai dilatih (e.g. <code>tunedModels/my-model-xxx</code>).</li>
                  <li>Masukkan ke dalam file <code>.env.local</code> pada project backend Anda.</li>
                </ol>
              </div>

            </div>
          </div>

        </div>

        {/* Bottom Actions */}
        <div className="flex gap-4 justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleSkip}
            className="px-6 py-3 border border-[#C3C6D7] dark:border-slate-800 rounded-xl font-bold text-sm text-[#434655] dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-[0.98]"
          >
            Atur Nanti
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-[#413EEB] to-[#6BF5F5] hover:opacity-90 text-white rounded-xl font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? "Menyimpan..." : "Simpan Preferensi"}
          </button>
        </div>

      </div>
    </div>
  );
}
