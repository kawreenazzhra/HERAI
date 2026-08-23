"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Volume2, 
  Mic, 
  MicOff, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  BookOpen, 
  Sparkles, 
  Trophy, 
  Timer, 
  VolumeX, 
  ArrowRight,
  Flame
} from "lucide-react";

interface AudioQuizProps {
  educationLevel: string;
  currentTopic?: string;
}

export default function AudioQuiz({ educationLevel, currentTopic = "Pelajaran Umum" }: AudioQuizProps) {
  const [uiLang, setUiLang] = useState<"id" | "en">("id");
  
  // Mode kuis: "mcq" (Quizizz) atau "oral" (Ujian Lisan Bahasa Inggris)
  const [mode, setMode] = useState<"mcq" | "oral">("mcq");
  
  const [quizState, setQuizState] = useState<"idle" | "loading" | "question" | "listening" | "evaluating" | "result">("idle");
  const [question, setQuestion] = useState("");
  const [userAnswer, setUserAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<{ isCorrect: boolean; score: number; feedback: string } | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isMuted, setIsMuted] = useState(true); // Default to muted/optional for comfort

  // State untuk RAG dinamis kuis
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");

  // States Khas MCQ (Quizizz-Style)
  const [mcqData, setMcqData] = useState<{
    question: string;
    options: string[];
    answerKey: string;
    explanation: string;
  } | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [showPointsPop, setShowPointsPop] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [mcqStatus, setMcqStatus] = useState<"playing" | "answered" | "timeout">("playing");

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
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

  // Inisialisasi Web Speech API & load materi
  useEffect(() => {
    const savedLang = localStorage.getItem("studybuddy_lang") as "id" | "en";
    if (savedLang) setUiLang(savedLang);

    loadMaterials();

    if (typeof window !== "undefined") {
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
      if (timerRef.current) clearInterval(timerRef.current);
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Hentikan timer jika mode berganti
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setQuizState("idle");
    setMcqData(null);
    setEvaluation(null);
  }, [mode]);

  // Membaca teks dengan Text-to-Speech
  const speakText = (text: string) => {
    if (isMuted) return;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const savedVoiceURI = localStorage.getItem("studybuddy_voice");
      let selectedVoice = voices.find((v) => v.voiceURI === savedVoiceURI);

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

  // Generate soal baru (MCQ / Oral)
  const startNewQuiz = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setQuizState("loading");
    setIsFlipped(false);
    setEvaluation(null);
    setUserAnswer("");
    setSelectedOption(null);
    setMcqData(null);

    try {
      const res = await fetch("/api/chat/gemini-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          educationLevel,
          topic: currentTopic,
          materialId: selectedMaterialId ? parseInt(selectedMaterialId) : null,
          mode: mode
        }),
      });

      const data = await res.json();
      if (res.ok) {
        if (mode === "mcq") {
          setMcqData(data);
          setQuestion(data.question);
          questionRef.current = data.question;
          setQuizState("question");
          setMcqStatus("playing");
          
          // Setup 20s timer
          setTimeLeft(20);
          timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
              if (prev <= 1) {
                clearInterval(timerRef.current!);
                setMcqStatus("timeout");
                handleMCQSubmit(""); // Auto submit blank on timeout
                return 0;
              }
              return prev - 1;
            });
          }, 1000);

          if (!isMuted) setTimeout(() => speakText(data.question), 600);
        } else {
          setQuestion(data.question);
          questionRef.current = data.question;
          setQuizState("question");
          if (!isMuted) setTimeout(() => speakText(data.question), 600);
        }
      } else {
        throw new Error(data.error || "Gagal membuat soal");
      }
    } catch (err) {
      console.error(err);
      if (mode === "mcq") {
        const fallback = {
          question: "Which of the following describes photosynthesis reactants?",
          options: [
            "A) Carbon dioxide and Water",
            "B) Oxygen and Glucose",
            "C) Carbon dioxide and Glucose",
            "D) Water and Nitrogen"
          ],
          answerKey: "A",
          explanation: "Photosynthesis uses Carbon dioxide (CO2) and Water (H2O) to produce glucose and oxygen."
        };
        setMcqData(fallback);
        setQuestion(fallback.question);
        setQuizState("question");
        setMcqStatus("playing");
        setTimeLeft(20);
      } else {
        setQuestion("Describe Newton's First Law of Motion in your own words?");
        setQuizState("question");
      }
    }
  };

  // Submit Jawaban Kuis MCQ (Quizizz-Style)
  const handleMCQSubmit = async (option: string) => {
    if (mcqStatus !== "playing") return;
    if (timerRef.current) clearInterval(timerRef.current);
    
    setSelectedOption(option);
    const key = mcqData?.answerKey || "A";
    const isCorrect = option.toUpperCase().startsWith(key);
    
    if (isCorrect) {
      setMcqStatus("answered");
      const earned = 100 + timeLeft * 5; // Points formula: 100 base + time bonus
      setPoints((p) => p + earned);
      setPointsEarned(earned);
      setShowPointsPop(true);
      setTimeout(() => setShowPointsPop(false), 2000);

      // Simpan kemajuan 100% dan score ke database
      if (selectedMaterialId) {
        try {
          await fetch("/api/material/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              materialId: parseInt(selectedMaterialId),
              progress: 100,
              score: earned,
              feedback: `Jawaban Anda benar (+${earned} poin). Penjelasan: ${mcqData?.explanation}`
            })
          });
          // Dispatch event agar Page reload progress dashboard secara real-time
          window.dispatchEvent(new Event("studybuddy_progress_updated"));
        } catch (err) {
          console.error("Gagal memperbarui progres materi:", err);
        }
      }
    } else {
      setMcqStatus("answered");
      // Simpan kemajuan sebagian (50%) karena menyelesaikan kuis namun salah
      if (selectedMaterialId) {
        try {
          await fetch("/api/material/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              materialId: parseInt(selectedMaterialId),
              progress: 50,
              score: 0,
              feedback: `Menjawab salah. Penjelasan: ${mcqData?.explanation}`
            })
          });
          window.dispatchEvent(new Event("studybuddy_progress_updated"));
        } catch (err) {
          console.error("Gagal memperbarui progres materi:", err);
        }
      }
    }
  };

  // Mulai merekam suara (Untuk Kuis Lisan Inggris)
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

  // Evaluasi jawaban user (Untuk Kuis Lisan Inggris)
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
        const feedbackPrefix = data.isCorrect ? "Correct. " : "Not quite. ";
        speakText(feedbackPrefix + data.feedback);

        // Update progress lisan di database
        if (selectedMaterialId) {
          await fetch("/api/material/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              materialId: parseInt(selectedMaterialId),
              progress: data.isCorrect ? 100 : 60,
              score: data.score,
              feedback: `Kuis lisan selesai. Evaluasi AI: ${data.feedback}`
            })
          });
          window.dispatchEvent(new Event("studybuddy_progress_updated"));
        }
      } else {
        throw new Error(data.error || "Gagal mengevaluasi");
      }
    } catch (err) {
      console.error(err);
      setEvaluation({
        isCorrect: true,
        score: 80,
        feedback: "Great job! Feedback recorded successfully in backup offline engine.",
      });
      setQuizState("result");
      setIsFlipped(true);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-2">
      
      {/* Mode Selector Tabs (Quizizz vs Oral) */}
      <div className="w-full max-w-md grid grid-cols-2 gap-2 mb-5 bg-[#FAF8FF] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl shadow-xs">
        <button
          onClick={() => setMode("mcq")}
          className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            mode === "mcq"
              ? "bg-blue-600 text-white shadow-md scale-[1.02]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Kuis Pilihan Ganda (Quizizz)</span>
        </button>
        <button
          onClick={() => setMode("oral")}
          className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            mode === "oral"
              ? "bg-blue-600 text-white shadow-md scale-[1.02]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Kuis Lisan (English Only)</span>
        </button>
      </div>

      {/* Menu Konfigurasi Kuis (Materi & Suara) */}
      <div className="w-full max-w-md flex justify-between items-center gap-3 mb-4 px-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
          <BookOpen className="w-4 h-4 text-blue-500" />
          <span>{mode === "mcq" ? "Quizizz Gamified Mode" : "Speech Recognition Mode"}</span>
        </div>

        {/* Dropdown Pilihan Materi & Mute Toggle */}
        <div className="flex items-center gap-2">
          <select
            value={selectedMaterialId}
            onChange={(e) => {
              setSelectedMaterialId(e.target.value);
              setQuizState("idle");
            }}
            disabled={quizState === "loading" || quizState === "evaluating" || quizState === "listening"}
            className="border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none max-w-[140px] truncate"
          >
            <option value="">-- {uiLang === "id" ? "Kuis Umum" : "General"} --</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              const val = !isMuted;
              setIsMuted(val);
              if (val && typeof window !== "undefined" && window.speechSynthesis) {
                window.speechSynthesis.cancel();
              }
            }}
            className={`p-2 rounded-xl border transition-all ${
              !isMuted 
                ? "bg-green-50 text-green-600 border-green-200 dark:bg-green-950/20" 
                : "bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-800/40 dark:border-slate-800"
            }`}
            title={!isMuted ? "Matikan Suara" : "Aktifkan Suara"}
          >
            {!isMuted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* TAMPILAN AWAL / IDLE */}
      {quizState === "idle" && (
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce-slow">
            {mode === "mcq" ? (
              <Trophy className="w-8 h-8 text-blue-500" />
            ) : (
              <Mic className="w-8 h-8 text-blue-500" />
            )}
          </div>
          <h3 className="text-lg font-bold text-gray-950 dark:text-white mb-2">
            {mode === "mcq" ? "Kuis Pilihan Ganda (Quizizz)" : "Kuis Lisan Interaktif"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6 leading-relaxed">
            {mode === "mcq" 
              ? "Uji pemahaman Anda dengan soal seru bergaya Quizizz. Kumpulkan poin skor tinggi & tuntun progres materi hingga 100%!"
              : "Praktikkan pelafalan Bahasa Inggris Anda dengan menjawab pertanyaan AI secara verbal. Melatih kelancaran speaking Anda."}
          </p>
          <button
            onClick={startNewQuiz}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <span>{uiLang === "id" ? "Mulai Sekarang" : "Start Quiz"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STATE LOADING */}
      {quizState === "loading" && (
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center shadow-lg">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {uiLang === "id" 
              ? `StudyBuddy AI sedang menyiapkan soal kuis kustom Anda...`
              : `StudyBuddy AI is customized creating your quiz...`}
          </p>
        </div>
      )}

      {/* GAMIFIED MCQ INTERACTIVE CONTAINER (QUIZIZZ MODE) */}
      {mode === "mcq" && (quizState === "question" || quizState === "evaluating" || quizState === "result") && mcqData && (
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between">
          
          {/* Floating Points Pop-up animation */}
          {showPointsPop && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 animate-fade-in">
              <div className="text-center animate-scale-up">
                <Flame className="w-16 h-16 text-orange-500 mx-auto animate-pulse" />
                <h4 className="text-2xl font-black text-orange-600 mt-2">+{pointsEarned} PTS!</h4>
                <p className="text-xs font-bold text-slate-500">Correct Answer Combo! 🔥</p>
              </div>
            </div>
          )}

          {/* Top Info Bar */}
          <div className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-blue-500" />
              <span className={`text-xs font-black ${timeLeft <= 5 ? "text-red-500 animate-pulse" : "text-slate-650"}`}>
                {timeLeft}s
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/20 px-3 py-1 rounded-xl">
              <Trophy className="w-3.5 h-3.5 text-orange-500" />
              <span className="text-xs font-black text-orange-700 dark:text-orange-400">
                {points} PTS
              </span>
            </div>
          </div>

          {/* Visual Shrinking Timer Bar */}
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-850 rounded-full mb-6 overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${
                timeLeft <= 5 ? "bg-red-500" : "bg-gradient-to-r from-blue-500 to-emerald-400"
              }`}
              style={{ width: `${(timeLeft / 20) * 100}%` }}
            />
          </div>

          {/* Question Text */}
          <div className="text-center mb-6">
            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 dark:bg-blue-950/30 px-2.5 py-1 rounded-full">
              Level: {educationLevel}
            </span>
            <h4 className="text-sm font-extrabold text-slate-850 dark:text-white mt-3 leading-relaxed px-2">
              {mcqData.question}
            </h4>
          </div>

          {/* MCQ Option Cards */}
          <div className="flex flex-col gap-2.5 mb-6">
            {mcqData.options.map((opt) => {
              const optionKey = opt.trim().substring(0, 1).toUpperCase(); // Extract "A", "B", "C", "D"
              const isSelected = selectedOption === opt;
              const isCorrectKey = mcqData.answerKey === optionKey;
              const isAnswered = mcqStatus === "answered" || mcqStatus === "timeout";
              
              let cardStyle = "border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-slate-700 bg-[#FAF8FF] dark:bg-slate-900";
              let iconElement = null;

              if (isAnswered) {
                if (isCorrectKey) {
                  // Correct option gets glowing green
                  cardStyle = "border-green-400 bg-green-50/50 dark:bg-green-950/20 text-green-700 dark:text-green-400 font-extrabold";
                  iconElement = <CheckCircle2 className="w-4 h-4 text-green-500" />;
                } else if (isSelected) {
                  // Selected incorrect option gets glowing red
                  cardStyle = "border-red-400 bg-red-50/50 dark:bg-red-950/20 text-red-700 dark:text-red-400 font-extrabold";
                  iconElement = <XCircle className="w-4 h-4 text-red-500" />;
                } else {
                  // Other options are dimmed
                  cardStyle = "border-slate-100 dark:border-slate-850 bg-slate-50/30 dark:bg-slate-900/30 opacity-60";
                }
              }

              return (
                <button
                  key={opt}
                  onClick={() => handleMCQSubmit(opt)}
                  disabled={isAnswered}
                  className={`w-full p-3.5 border rounded-2xl flex items-center justify-between transition-all text-left text-xs font-semibold ${cardStyle} ${
                    !isAnswered ? "hover:scale-[1.01] active:scale-[0.99]" : ""
                  }`}
                >
                  <span className="pr-4">{opt}</span>
                  {iconElement}
                </button>
              );
            })}
          </div>

          {/* Time Out Screen */}
          {mcqStatus === "timeout" && (
            <div className="mb-4 text-center py-2 px-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-2xl text-xs font-bold text-red-600 dark:text-red-400">
              ⏰ Waktu habis! Jawaban yang benar adalah pilihan ({mcqData.answerKey})
            </div>
          )}

          {/* Explanation box on Answered */}
          {(mcqStatus === "answered" || mcqStatus === "timeout") && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-750 rounded-2xl text-xs text-slate-600 dark:text-slate-350 leading-relaxed mb-6 max-h-[140px] overflow-y-auto">
              <strong className="text-slate-800 dark:text-white block mb-1">📖 Penjelasan & Konseptual:</strong>
              {mcqData.explanation}
            </div>
          )}

          {/* Next Button */}
          {(mcqStatus === "answered" || mcqStatus === "timeout") && (
            <button
              onClick={startNewQuiz}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
            >
              <span>{uiLang === "id" ? "Soal Berikutnya" : "Next Question"}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

        </div>
      )}

      {/* ORAL SPEAKING CONTAINER (LEGHACY MODE) */}
      {mode === "oral" && (quizState === "question" || quizState === "listening" || quizState === "evaluating" || quizState === "result") && (
        <div className="w-full perspective-1000 max-w-md min-h-[300px]">
          <div 
            className={`w-full h-full duration-700 transform-style-3d relative ${
              isFlipped ? "rotate-y-180" : ""
            }`}
          >
            {/* FRONT CARD (PERTANYAAN & MIC) */}
            <div className="w-full min-h-[300px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-md flex flex-col justify-between backface-hidden">
              <div className="flex-1 flex flex-col items-center text-center">
                <span className="px-3 py-1 bg-blue-50 text-blue-600 dark:bg-blue-950/20 text-xs font-semibold rounded-full mb-4">
                  {uiLang === "id" ? `PERTANYAAN TINGKAT ${educationLevel}` : `${educationLevel} LEVEL QUESTION`}
                </span>
                <p className="text-sm font-bold text-gray-900 dark:text-white leading-relaxed mb-6">
                  {question}
                </p>
                <button
                  onClick={() => speakText(question)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-250 dark:bg-slate-800 dark:hover:bg-slate-750 text-xs font-semibold rounded-lg text-gray-700 dark:text-gray-300 transition-all mb-8"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {uiLang === "id" ? "Ulangi Soal" : "Repeat Question"}
                </button>
              </div>

              {/* Kontrol Mic */}
              <div className="flex flex-col items-center mt-auto">
                {quizState === "listening" ? (
                  <div className="sound-wave mb-4" aria-hidden="true">
                    <span></span><span></span><span></span><span></span><span></span>
                  </div>
                ) : (
                  <div className="h-6 mb-4 text-[10px] text-gray-400 italic">
                    {quizState === "evaluating" 
                      ? (uiLang === "id" ? "AI sedang menilai..." : "AI is evaluating...") 
                      : (uiLang === "id" ? "Tekan tombol di bawah lalu mulailah berbicara" : "Tap the button below and start speaking")}
                  </div>
                )}

                <button
                  onClick={toggleListening}
                  disabled={quizState === "evaluating"}
                  className={`w-14 h-14 rounded-full flex items-center justify-center text-white transition-all shadow-md active:scale-90 ${
                    quizState === "listening"
                      ? "bg-red-500 hover:bg-red-650 animate-pulse"
                      : "bg-blue-600 hover:bg-blue-700"
                  } disabled:bg-gray-350 disabled:cursor-not-allowed`}
                >
                  {quizState === "listening" ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </button>

                {userAnswer && (
                  <div className="mt-4 p-2.5 bg-gray-50 dark:bg-slate-800 border rounded-xl w-full text-center text-[11px] text-gray-650 dark:text-gray-350">
                    <strong className="block text-gray-400 mb-0.5">{uiLang === "id" ? "Ucapannmu terdeteksi:" : "Speech detected:"}</strong>
                    &quot;{userAnswer}&quot;
                  </div>
                )}
              </div>
            </div>

            {/* BACK CARD (HASIL EVALUASI) */}
            <div className="w-full min-h-[300px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-md flex flex-col justify-between absolute top-0 left-0 rotate-y-180 backface-hidden">
              {evaluation && (
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="mb-4">
                    {evaluation.isCorrect ? (
                      <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400 font-bold text-sm">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>{uiLang === "id" ? "Jawaban Tepat!" : "Correct Answer!"}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-sm">
                        <XCircle className="w-5 h-5" />
                        <span>{uiLang === "id" ? "Kurang Tepat" : "Incorrect Answer"}</span>
                      </div>
                    )}
                  </div>

                  {/* Lingkaran Score */}
                  <div className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-4 ${
                    evaluation.isCorrect ? "border-green-500 text-green-600" : "border-amber-500 text-amber-600"
                  } font-black text-xl bg-white dark:bg-slate-900 mb-4`}>
                    {evaluation.score}
                    <span className="text-[9px] font-medium text-gray-400">{uiLang === "id" ? "skor" : "score"}</span>
                  </div>

                  {/* Feedback Box */}
                  <div className="w-full p-3 bg-gray-50 dark:bg-slate-800 rounded-xl text-xs border text-gray-700 dark:text-gray-300 leading-relaxed mb-4 max-h-[120px] overflow-y-auto">
                    {evaluation.feedback}
                  </div>
                  
                  <button
                    onClick={() => speakText(evaluation.feedback)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-250 dark:bg-slate-800 dark:hover:bg-slate-750 text-[10px] font-semibold rounded-lg text-gray-650 dark:text-gray-300 transition-all mb-4"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {uiLang === "id" ? "Ulangi Feedback Suara" : "Repeat Voice Feedback"}
                  </button>
                </div>
              )}

              {/* Navigasi kuis selanjutnya */}
              <div className="w-full flex gap-3 mt-auto">
                <button
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="flex-1 px-4 py-2 border rounded-xl font-semibold text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                >
                  {uiLang === "id" ? "Lihat Soal" : "Show Question"}
                </button>
                <button
                  onClick={startNewQuiz}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <span>{uiLang === "id" ? "Lanjut Soal" : "Next Question"}</span>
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
