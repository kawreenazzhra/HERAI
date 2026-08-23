"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, Settings } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  
  // Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [educationLevel, setEducationLevel] = useState("IGCSE"); // IGCSE, A-Levels, IB Diploma, SAT Prep
  
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (res.ok && data.loggedIn) {
          router.push("/");
        }
      } catch (err) {
        console.error(err);
      }
    };
    checkAuth();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password minimal harus 8 karakter");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          educationLevel
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem("studybuddy_user", JSON.stringify(data.user));
        // Arahkan langsung ke Setup Aksesibilitas Onboarding
        router.push("/setup");
      } else {
        setError(data.error || "Gagal mendaftar. Silakan coba lagi.");
      }
    } catch (err) {
      console.error(err);
      setError("Koneksi gagal. Silakan coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  };

  const eduLevels = ["IGCSE", "A-Levels", "IB Diploma", "SAT Prep"];

  return (
    <div className="min-h-screen w-full flex flex-col justify-center items-center p-6 bg-gradient-to-b from-[#FAF8FF] to-[#FAF8FF] dark:from-slate-950 dark:to-slate-900 overflow-y-auto">
      {/* Container Utama */}
      <div className="w-full max-w-[448px] flex flex-col gap-6">
        
        {/* Background+Border+Shadow Card */}
        <div className="bg-white dark:bg-slate-900 border border-[#C3C6D7] dark:border-slate-800 rounded-2xl p-8 shadow-md flex flex-col gap-6">
          
          {/* Header Section */}
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-16 h-16 bg-[#2563EB]/10 rounded-full flex items-center justify-center mb-1">
              <Sparkles className="w-8 h-8 text-[#004AC6] dark:text-blue-400" />
            </div>
            <h1 className="font-extrabold text-2xl tracking-tight text-[#131B2E] dark:text-white font-sans">
              Daftar StudyBuddy
            </h1>
            <p className="text-sm text-[#434655] dark:text-slate-400 font-medium">
              Buat akun belajarmu secara gratis sekarang.
            </p>
          </div>

          {error && (
            <div className="p-3.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs font-semibold rounded-xl border border-red-200 dark:border-red-900/30">
              {error}
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Nama Lengkap */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                Nama Lengkap
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkapmu"
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#C3C6D7] dark:border-slate-700 rounded-full text-sm text-[#131B2E] dark:text-white placeholder-[#737686] outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                aria-label="Input Nama Lengkap Anda"
              />
            </div>

            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contoh@email.com"
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#C3C6D7] dark:border-slate-700 rounded-full text-sm text-[#131B2E] dark:text-white placeholder-[#737686] outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                aria-label="Input Email Anda"
              />
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#C3C6D7] dark:border-slate-700 rounded-full text-sm text-[#131B2E] dark:text-white placeholder-[#737686] outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                aria-label="Input Password Minimal 8 Karakter"
              />
            </div>

            {/* Konfirmasi Password */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirmPassword" className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                Konfirmasi Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password di atas"
                className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#C3C6D7] dark:border-slate-700 rounded-full text-sm text-[#131B2E] dark:text-white placeholder-[#737686] outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                aria-label="Konfirmasi Ulang Password Anda"
              />
            </div>

            {/* Tingkat Pendidikan (Segmented Control / Bento Grid Style) */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-bold text-[#131B2E] dark:text-slate-200">
                Tingkat Pendidikan
              </span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih Tingkat Pendidikan">
                {eduLevels.map((lvl) => {
                  const isActive = educationLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEducationLevel(lvl)}
                      className={`py-3 px-4 text-sm font-bold rounded-xl border text-center transition-all duration-300 ${
                        isActive
                          ? "bg-gradient-to-r from-[#413EEB] to-[#6BF5F5] border-transparent text-[#EEEFFF] shadow-md shadow-blue-500/10"
                          : "bg-[#F2F3FF] dark:bg-slate-800 hover:bg-[#E2E5FF] dark:hover:bg-slate-700 border-[#C3C6D7] dark:border-slate-700 text-[#434655] dark:text-slate-350"
                      }`}
                      aria-pressed={isActive}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions:margin */}
            <div className="flex flex-col gap-4 mt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#413EEB] to-[#6BF5F5] hover:opacity-90 text-white rounded-full font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? "Mendaftarkan..." : "Daftar Akun"}
              </button>

              <div className="flex items-center justify-center my-1">
                <div className="flex-1 border-t border-[#C3C6D7] dark:border-slate-800"></div>
                <span className="px-3 text-xs font-bold text-[#434655] dark:text-slate-500">atau</span>
                <div className="flex-1 border-t border-[#C3C6D7] dark:border-slate-800"></div>
              </div>

              {/* Google Button */}
              <button
                type="button"
                onClick={() => {
                  alert("Google Sign-In terintegrasi pada tombol Calendar di dashboard.");
                }}
                className="w-full py-3 border border-[#C3C6D7] dark:border-slate-800 bg-white dark:bg-slate-900 rounded-full text-sm font-bold text-[#004AC6] hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
              >
                {/* Custom Google SVG Icon */}
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.84 14.96 1 12 1 7.37 1 3.42 3.66 1.5 7.57l3.79 2.94C6.18 7.56 8.87 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.82-.07-1.6-.22-2.36H12v4.51h6.46c-.28 1.47-1.11 2.72-2.36 3.56v2.96h3.8c2.23-2.05 3.59-5.07 3.59-8.67z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.8-2.96c-1.05.7-2.4 1.12-4.16 1.12-3.13 0-5.82-2.52-6.71-5.47l-3.79 2.93C3.42 20.34 7.37 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.29 13.72c-.22-.67-.35-1.39-.35-2.13s.13-1.46.35-2.13L1.5 6.52C.54 8.44 0 10.56 0 12.72s.54 4.28 1.5 6.2l3.79-2.93c-.22-.68-.35-1.39-.35-2.13s.13-1.45.35-2.12z"
                  />
                </svg>
                <span>Daftar dengan Google</span>
              </button>
            </div>
          </form>

          {/* Bottom link to Login */}
          <div className="flex justify-center text-center mt-2">
            <span className="text-sm text-[#434655] dark:text-slate-400">
              Sudah punya akun?{" "}
              <Link href="/login" className="font-bold text-[#004AC6] hover:underline">
                Masuk
              </Link>
            </span>
          </div>
        </div>

        {/* Footer / Onboarding Preferences Help Link */}
        <div className="flex justify-center items-center gap-1.5 text-sm text-[#434655] dark:text-slate-500 py-2">
          <Settings className="w-4 h-4 text-[#434655] dark:text-slate-500" />
          <Link href="/setup" className="font-bold hover:underline">
            Pengaturan Gaya Belajar & Tutor
          </Link>
        </div>
      </div>
    </div>
  );
}
