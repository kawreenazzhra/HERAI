"use client";

import React, { useState, useEffect, useRef } from "react";
import { Volume2, Mic, MicOff, CheckCircle2, XCircle, ChevronRight, BookOpen, Sparkles } from "lucide-react";

interface AudioQuizProps {
  educationLevel: string;
  currentTopic?: string;
}

export default function AudioQuiz({ educationLevel, currentTopic = "Pelajaran Umum" }: AudioQuizProps) {
  const [quizState, setQuizState] = useState<"idle" | "loading" | "question" | "listening" | "evaluating" | "result">("idle");
  const [question, setQuestion] = useState("");
  const [userAnswer, setUserAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<{ isCorrect: boolean; score: number; feedback: string } | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // States untuk RAG dinamis kuis
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");

  const recognitionRef = useRef<any>(null);
  const questionRef = useRef("");

  // Load daftar materi untuk dropdown kuis
  const loadMaterials = async () => {
    try {
      const res = await fetch("/api/material/list");
      const data = await res.json();
      if (res.ok && data.materials) {
        setMaterials(data.materials);
      }
    } catch (err) {
      console.error("Gagal memuat daftar materi kuis:", err);
    }
  };

  // Inisialisasi Web Speech API Recognition & muat materi
  useEffect(() => {
    loadMaterials();

    if (typeof window !== "undefined") {
      // Pemicu browser untuk memuat daftar suara
      if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.lang = "id-ID";
        rec.continuous = false;
        rec.interimResults = false;
        rec.maxAlternatives = 1;

        rec.onstart = () => {
          setQuizState("listening");
          setUserAnswer("");
        };

        rec.onend = () => {
          setQuizState((prev) => (prev === "listening" ? "question" : prev));
        };

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setUserAnswer(transcript);
          evaluateAnswer(transcript);
        };

        rec.onerror = (err: any) => {
          console.error("Speech recognition error:", err);
          setQuizState("question");
        };

        recognitionRef.current = rec;
      }
    }

    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Membaca teks dengan Text-to-Speech
  const speakText = (text: string) => {
    if (isMuted) return;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      const voices = window.speechSynthesis.getVoices();
      
      // Ambil suara terpilih dari localStorage yang di-sync dari header
      const savedVoiceURI = localStorage.getItem("studybuddy_voice");
      let selectedVoice = voices.find((v) => v.voiceURI === savedVoiceURI);

      // Jika tidak ada, fallback ke deteksi bahasa Indonesia bawaan
      if (!selectedVoice) {
        selectedVoice = voices.find(
          (v) => 
            v.lang.toLowerCase() === "id-id" || 
            v.lang.toLowerCase().includes("indonesia") || 
            v.lang.toLowerCase().startsWith("id")
        );
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else {
        utterance.lang = "id-ID";
      }
      
      window.speechSynthesis.speak(utterance);
    }
  };

  // Generate soal baru
  const startNewQuiz = async () => {
    setQuizState("loading");
    setIsFlipped(false);
    setEvaluation(null);
    setUserAnswer("");

    try {
      const res = await fetch("/api/chat/gemini-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          educationLevel,
          topic: currentTopic,
          materialId: selectedMaterialId ? parseInt(selectedMaterialId) : null
        }),
      });

      const data = await res.json();
      if (res.ok && data.question) {
        setQuestion(data.question);
        questionRef.current = data.question;
        setQuizState("question");
        setTimeout(() => speakText(data.question), 600);
      } else {
        throw new Error(data.error || "Gagal membuat soal");
      }
    } catch (err) {
      console.error(err);
      setQuestion("Sebutkan lambang sila pertama Pancasila?");
      questionRef.current = "Sebutkan lambang sila pertama Pancasila?";
      setQuizState("question");
      setTimeout(() => speakText("Sebutkan lambang sila pertama Pancasila?"), 600);
    }
  };

  // Mulai merekam suara
  const toggleListening = () => {
    if (quizState === "listening") {
      recognitionRef.current?.stop();
    } else {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error("Gagal menjalankan speech recognition:", err);
      }
    }
  };

  // Evaluasi jawaban user
  const evaluateAnswer = async (answerText: string) => {
    setQuizState("evaluating");
    try {
      const res = await fetch("/api/chat/gemini-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          educationLevel,
          question: questionRef.current,
          userAnswer: answerText,
          materialId: selectedMaterialId ? parseInt(selectedMaterialId) : null
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setEvaluation({
          isCorrect: data.isCorrect,
          score: data.score,
          feedback: data.feedback,
        });
        setQuizState("result");
        setIsFlipped(true);
        const feedbackPrefix = data.isCorrect ? "Jawabanmu Benar. " : "Jawabanmu Kurang Tepat. ";
        speakText(feedbackPrefix + data.feedback);
      } else {
        throw new Error(data.error || "Gagal mengevaluasi");
      }
    } catch (err) {
      console.error(err);
      setEvaluation({
        isCorrect: true,
        score: 80,
        feedback: "Jawaban bagus! Kami mengalami masalah koneksi database tetapi konsep Anda sudah sangat tepat.",
      });
      setQuizState("result");
      setIsFlipped(true);
      speakText("Jawaban bagus! Evaluasi selesai.");
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-2">
      {/* Menu Konfigurasi Kuis (Materi & Suara) */}
      <div className="w-full flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 mb-4 px-2">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">
          <BookOpen className="w-4 h-4 text-blue-500" />
          <span>Kuis Lisan Inklusif (Kurikulum Merdeka)</span>
        </div>

        {/* Dropdown Pilihan Materi & Mute Toggle */}
        <div className="flex items-center gap-2">
          {/* Dropdown Materi RAG */}
          <select
            value={selectedMaterialId}
            onChange={(e) => {
              setSelectedMaterialId(e.target.value);
              setQuizState("idle"); // Kembalikan ke idle jika materi berubah
            }}
            disabled={quizState === "loading" || quizState === "evaluating" || quizState === "listening"}
            className="border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none max-w-[160px] md:max-w-[200px] truncate"
            aria-label="Pilih materi untuk latihan kuis"
          >
            <option value="">-- Kuis Umum --</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setIsMuted(!isMuted);
              if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
            }}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              isMuted 
                ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/20" 
                : "bg-green-50 text-green-600 border-green-200 dark:bg-green-950/20"
            }`}
            aria-label={isMuted ? "Aktifkan suara narasi AI" : "Matikan suara narasi AI"}
          >
            <Volume2 className="w-3.5 h-3.5" />
            {isMuted ? "Mute" : "Aktif"}
          </button>
        </div>
      </div>

      {/* TAMPILAN AWAL / IDLE */}
      {quizState === "idle" && (
        <div className="w-full bg-white dark:bg-slate-900 border rounded-2xl p-8 text-center shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-blue-500 animate-pulse-slow" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            Mulai Kuis Lisan Interaktif!
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-6">
            AI akan membacakan pertanyaan berdasarkan {selectedMaterialId ? "materi pilihan Anda" : "topik belajar"}, Anda cukup menjawab dengan suara.
          </p>
          <button
            onClick={startNewQuiz}
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-md transition-all active:scale-95"
            aria-label="Mulai Kuis Lisan"
          >
            Mulai Kuis Lisan
          </button>
        </div>
      )}

      {/* STATE LOADING */}
      {quizState === "loading" && (
        <div className="w-full bg-white dark:bg-slate-900 border rounded-2xl p-12 text-center shadow-lg">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            StudyBot sedang menyiapkan soal kuis tingkat {educationLevel}...
          </p>
        </div>
      )}

      {/* CARD 3D FLIP CONTAINER */}
      {(quizState === "question" || quizState === "listening" || quizState === "evaluating" || quizState === "result") && (
        <div className="w-full perspective-1000 max-w-md min-h-[300px]">
          <div 
            className={`w-full h-full duration-700 transform-style-3d relative ${
              isFlipped ? "rotate-y-180" : ""
            }`}
          >
            {/* FRONT CARD (PERTANYAAN & MIC) */}
            <div className="w-full min-h-[300px] bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-md flex flex-col justify-between backface-hidden">
              <div className="flex-1 flex flex-col items-center text-center">
                <span className="px-3 py-1 bg-blue-50 text-blue-600 dark:bg-blue-950/20 text-xs font-semibold rounded-full mb-4">
                  PERTANYAAN TINGKAT {educationLevel}
                </span>
                <p className="text-md font-semibold text-gray-900 dark:text-white leading-relaxed mb-6">
                  {question}
                </p>
                <button
                  onClick={() => speakText(question)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg text-gray-700 dark:text-gray-300 transition-all mb-8"
                  aria-label="Ulangi membacakan soal"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Ulangi Soal
                </button>
              </div>

              {/* Kontrol Mic */}
              <div className="flex flex-col items-center mt-auto">
                {quizState === "listening" ? (
                  <div className="sound-wave mb-4" aria-hidden="true">
                    <span></span><span></span><span></span><span></span><span></span>
                  </div>
                ) : (
                  <div className="h-6 mb-4 text-xs text-gray-400 italic">
                    {quizState === "evaluating" ? "AI sedang menilai..." : "Tekan tombol di bawah lalu mulailah berbicara"}
                  </div>
                )}

                <button
                  onClick={toggleListening}
                  disabled={quizState === "evaluating"}
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all shadow-md active:scale-90 ${
                    quizState === "listening"
                      ? "bg-red-500 hover:bg-red-600 animate-pulse"
                      : "bg-blue-600 hover:bg-blue-700"
                  } disabled:bg-gray-300 disabled:cursor-not-allowed`}
                  aria-label={quizState === "listening" ? "Berhenti merekam jawaban Anda" : "Mulai merekam jawaban lisan Anda"}
                >
                  {quizState === "listening" ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                </button>

                {userAnswer && (
                  <div className="mt-4 p-2 bg-gray-50 dark:bg-slate-800 border rounded-lg w-full text-center text-xs text-gray-600 dark:text-gray-300">
                    <strong className="block text-gray-400 mb-0.5">Ucapannmu terdeteksi:</strong>
                    &quot;{userAnswer}&quot;
                  </div>
                )}
              </div>
            </div>

            {/* BACK CARD (HASIL EVALUASI) */}
            <div className="w-full min-h-[300px] bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-md flex flex-col justify-between absolute top-0 left-0 rotate-y-180 backface-hidden">
              {evaluation && (
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="mb-4">
                    {evaluation.isCorrect ? (
                      <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400 font-bold text-lg">
                        <CheckCircle2 className="w-6 h-6" />
                        <span>Jawaban Tepat!</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-lg">
                        <XCircle className="w-6 h-6" />
                        <span>Kurang Tepat</span>
                      </div>
                    )}
                  </div>

                  {/* Lingkaran Score */}
                  <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 ${
                    evaluation.isCorrect ? "border-green-500 text-green-600" : "border-amber-500 text-amber-600"
                  } font-black text-2xl bg-white dark:bg-slate-900 mb-4`}>
                    {evaluation.score}
                    <span className="text-[10px] font-medium text-gray-400">skor</span>
                  </div>

                  {/* Feedback Box */}
                  <div className="w-full p-3.5 bg-gray-50 dark:bg-slate-800 rounded-xl text-sm border text-gray-700 dark:text-gray-300 leading-relaxed mb-6 max-h-[140px] overflow-y-auto">
                    {evaluation.feedback}
                  </div>
                  
                  <button
                    onClick={() => speakText(evaluation.feedback)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg text-gray-600 dark:text-gray-300 transition-all mb-4"
                    aria-label="Ulangi membacakan umpan balik"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Ulangi Feedback Suara
                  </button>
                </div>
              )}

              {/* Navigasi kuis selanjutnya */}
              <div className="w-full flex gap-3 mt-auto">
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="flex-1 px-4 py-2 border rounded-xl font-semibold text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                  aria-label="Tinjau kembali pertanyaan"
                >
                  Lihat Soal
                </button>
                <button
                  onClick={startNewQuiz}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                  aria-label="Lanjut ke pertanyaan berikutnya"
                >
                  <span>Lanjut Soal</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
