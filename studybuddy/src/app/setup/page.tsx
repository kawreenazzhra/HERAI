"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Headphones, 
  Type, 
  Hand, 
  LayoutGrid, 
  Volume2, 
  Eye, 
  Accessibility, 
  HelpCircle,
  Sparkles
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
        } else if (res.ok && data.loggedIn && data.preferences) {
          // Prefill with existing database preferences if they exist
          const p = data.preferences;
          if (p.textSize) setTextSize(p.textSize);
          if (p.highContrast !== undefined) setHighContrast(p.highContrast);
          if (p.reducedMotion !== undefined) setReducedMotion(p.reducedMotion);
          if (p.audioLearning !== undefined) setAudioLearning(p.audioLearning);
          if (p.autoRead !== undefined) setAutoRead(p.autoRead);
          if (p.speechRate) setSpeechRate(p.speechRate);
          if (p.learningStyle) setLearningStyle(p.learningStyle);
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
          learningStyle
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
            <Accessibility className="w-8 h-8 text-blue-600" />
            Sesuaikan pengalaman belajarmu
          </h1>
          <p className="text-base text-[#434655] dark:text-slate-400 font-medium">
            StudyBuddy dapat menyesuaikan tampilan dan cara belajar sesuai kebutuhanmu.
          </p>
        </div>

        {/* Bento Grid: Preferences Containers */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Sisi Kiri: Tampilan & Audio (8 Columns) */}
          <div className="md:col-span-8 flex flex-col gap-6">
            
            {/* Card Tampilan */}
            <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-5">
              <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-500" />
                Tampilan
              </h2>

              {/* Ukuran Teks */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                  Ukuran Teks
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "normal", label: "Normal", sizeText: "A" },
                    { id: "large", label: "Besar", sizeText: "A+" },
                    { id: "extra-large", label: "Sangat Besar", sizeText: "A++" }
                  ].map((item) => {
                    const isActive = textSize === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTextSize(item.id as any)}
                        className={`py-3 px-2 border rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                          isActive
                            ? "bg-[#DBE1FF] border-[#2563EB] text-[#00174B] font-bold"
                            : "bg-[#F2F3FF] dark:bg-slate-800 hover:bg-[#E2E5FF] dark:hover:bg-slate-700 border-[#C3C6D7] dark:border-slate-700 text-[#434655] dark:text-slate-350"
                        }`}
                        aria-pressed={isActive}
                      >
                        <span className="font-extrabold text-base">{item.sizeText}</span>
                        <span className="text-xs">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles Tampilan */}
              <div className="flex flex-col gap-4 pt-2">
                {/* Kontras Tinggi */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                      Kontras Tinggi
                    </span>
                    <span className="text-xs text-[#434655] dark:text-slate-400">
                      Meningkatkan kejelasan warna dan teks.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHighContrast(!highContrast)}
                    className={`w-12 h-6 rounded-full relative transition-all outline-none ${
                      highContrast ? "bg-blue-600" : "bg-[#DAE2FD] dark:bg-slate-850"
                    }`}
                    aria-checked={highContrast}
                    role="switch"
                  >
                    <span className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-all ${
                      highContrast ? "right-0.5" : "left-0.5"
                    } border border-[#C3C6D7]`} />
                  </button>
                </div>

                {/* Kurangi Animasi */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                      Kurangi Animasi (Reduced Motion)
                    </span>
                    <span className="text-xs text-[#434655] dark:text-slate-400">
                      Meminimalkan pergerakan antarmuka yang tidak perlu.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className={`w-12 h-6 rounded-full relative transition-all outline-none ${
                      reducedMotion ? "bg-blue-600" : "bg-[#DAE2FD] dark:bg-slate-850"
                    }`}
                    aria-checked={reducedMotion}
                    role="switch"
                  >
                    <span className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-all ${
                      reducedMotion ? "right-0.5" : "left-0.5"
                    } border border-[#C3C6D7]`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Card Audio & Suara */}
            <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-5">
              <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2">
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
                      Gunakan suara untuk mendengarkan materi dan jawaban.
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
                      Materi baru otomatis dibacakan saat dibuka.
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

          {/* Sisi Kanan: Gaya Belajar (4 Columns) */}
          <div className="md:col-span-4">
            <div className="h-full bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold text-[#131B2E] dark:text-white flex items-center gap-2">
                  Gaya Belajar Pilihan
                </h2>
                <p className="text-xs text-[#434655] dark:text-slate-400">
                  Pilih cara kamu paling mudah menyerap informasi.
                </p>
              </div>

              {/* Grid 4 Pilihan Bento Style */}
              <div className="grid grid-cols-2 gap-3 flex-1">
                {[
                  { id: "audio", label: "Audio", icon: Headphones },
                  { id: "teks", label: "Teks", icon: Type },
                  { id: "interaktif", label: "Interaktif", icon: Hand },
                  { id: "kombinasi", label: "Kombinasi", icon: LayoutGrid }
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
