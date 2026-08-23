"use client";

import { useState, useEffect } from "react";
import { Sparkles, ArrowRight, ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";

interface Flashcard {
  term: string;
  definition: string;
}

interface FlashcardModeProps {
  materialId: string | null;
  uiLang: "id" | "en";
}

export default function FlashcardMode({ materialId, uiLang }: FlashcardModeProps) {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Track mastery
  const [masteredIndexes, setMasteredIndexes] = useState<Set<number>>(new Set());
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  useEffect(() => {
    if (!materialId) return;

    const fetchFlashcards = async () => {
      setIsLoading(true);
      setError("");
      setFlashcards([]);
      setCurrentIndex(0);
      setIsFlipped(false);
      setMasteredIndexes(new Set());
      setIsSessionComplete(false);

      try {
        const res = await fetch("/api/material/flashcards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ materialId: parseInt(materialId), lang: uiLang })
        });
        const data = await res.json();
        
        if (res.ok && data.flashcards) {
          setFlashcards(data.flashcards);
        } else {
          setError(data.error || "Gagal membuat flashcards.");
        }
      } catch (err) {
        setError("Gagal menghubungi server.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchFlashcards();
  }, [materialId, uiLang]);

  if (!materialId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400">
        <Sparkles className="w-12 h-12 mb-4 opacity-50" />
        <p>{uiLang === "id" ? "Pilih materi di pustaka untuk memulai mode Hafalan." : "Select a material from the library to start Memorization mode."}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500 font-medium animate-pulse">
          {uiLang === "id" ? "AI sedang membaca materi dan meracik Flashcards..." : "AI is reading material and generating Flashcards..."}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <p>{error}</p>
      </div>
    );
  }

  if (flashcards.length === 0) return null;

  const currentCard = flashcards[currentIndex];
  const progressPercent = Math.round((masteredIndexes.size / flashcards.length) * 100);

  const handleNext = () => {
    setIsFlipped(false);
    if (currentIndex < flashcards.length - 1) {
      setTimeout(() => setCurrentIndex(c => c + 1), 150);
    } else {
      setIsSessionComplete(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(c => c - 1), 150);
    }
  };

  const markMastered = () => {
    setMasteredIndexes(prev => {
      const next = new Set(prev);
      next.add(currentIndex);
      return next;
    });
    handleNext();
  };

  const markLearning = () => {
    setMasteredIndexes(prev => {
      const next = new Set(prev);
      next.delete(currentIndex);
      return next;
    });
    handleNext();
  };

  const resetSession = () => {
    setMasteredIndexes(new Set());
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsSessionComplete(false);
  };

  if (isSessionComplete) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full max-w-2xl mx-auto p-6 animate-in fade-in zoom-in duration-500">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 shadow-xl border border-slate-200 dark:border-slate-800 text-center w-full">
          <div className="w-24 h-24 bg-gradient-to-tr from-green-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-800 dark:text-white mb-2">
            {uiLang === "id" ? "Sesi Hafalan Selesai!" : "Memorization Session Complete!"}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 text-lg">
            {uiLang === "id" ? "Kamu menguasai" : "You mastered"} <strong className="text-emerald-600 dark:text-emerald-400">{masteredIndexes.size}</strong> {uiLang === "id" ? "dari" : "out of"} {flashcards.length} {uiLang === "id" ? "kartu." : "cards."}
          </p>
          
          <button 
            onClick={resetSession}
            className="flex items-center justify-center gap-2 w-full max-w-xs mx-auto py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold shadow-md shadow-blue-500/20 transition-all active:scale-95"
          >
            <RotateCcw className="w-5 h-5" />
            {uiLang === "id" ? "Ulangi Kartu Tersisa" : "Review Remaining Cards"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full w-full max-w-3xl mx-auto p-4 md:p-8">
      {/* Header & Progress */}
      <div className="w-full mb-8">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            {uiLang === "id" ? "Mode Hafalan Cepat" : "Quick Memorization Mode"}
          </h3>
          <span className="text-sm font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            {currentIndex + 1} / {flashcards.length}
          </span>
        </div>
        
        {/* Progress Bar (Mastery) */}
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden flex">
          <div 
            className="h-full bg-emerald-500 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-right mt-1.5 font-medium text-slate-400">
          {masteredIndexes.size} Mastered
        </p>
      </div>

      {/* 3D Flip Card Container */}
      <div 
        className="relative w-full aspect-[4/3] md:aspect-[16/9] max-h-[400px] perspective-1000 mb-10 cursor-pointer group"
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div className={`w-full h-full transition-transform duration-700 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          {/* Front of Card (Term) */}
          <div className="absolute w-full h-full backface-hidden bg-white dark:bg-slate-900 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-none border border-slate-200 dark:border-slate-800 p-8 flex flex-col items-center justify-center group-hover:-translate-y-1 transition-transform">
            <span className="absolute top-6 left-6 text-xs font-bold uppercase tracking-widest text-slate-400">
              {uiLang === "id" ? "Istilah" : "Term"}
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold text-slate-800 dark:text-white text-center leading-tight">
              {currentCard.term}
            </h2>
            <p className="absolute bottom-6 text-sm text-slate-400 flex items-center gap-1 animate-pulse">
              {uiLang === "id" ? "Ketuk untuk membalik" : "Tap to flip"}
            </p>
          </div>

          {/* Back of Card (Definition) */}
          <div className="absolute w-full h-full backface-hidden rotate-y-180 bg-blue-50 dark:bg-blue-950/20 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-none border border-blue-200 dark:border-blue-900 p-8 flex flex-col items-center justify-center overflow-y-auto">
            <span className="absolute top-6 left-6 text-xs font-bold uppercase tracking-widest text-blue-500">
              {uiLang === "id" ? "Definisi" : "Definition"}
            </span>
            <p className="text-xl md:text-2xl font-medium text-slate-700 dark:text-slate-200 text-center leading-relaxed max-w-2xl">
              {currentCard.definition}
            </p>
          </div>

        </div>
      </div>

      {/* Controls */}
      <div className="w-full flex items-center justify-between gap-4 max-w-2xl">
        <button 
          onClick={(e) => { e.stopPropagation(); handlePrev(); }}
          disabled={currentIndex === 0}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <ArrowLeft className="w-6 h-6 text-slate-600 dark:text-slate-400" />
        </button>

        <div className="flex flex-1 gap-3">
          <button 
            onClick={(e) => { e.stopPropagation(); markLearning(); }}
            className="flex-1 py-4 rounded-2xl bg-orange-100 dark:bg-orange-500/10 text-orange-700 dark:text-orange-500 font-bold hover:bg-orange-200 dark:hover:bg-orange-500/20 border border-orange-200 dark:border-orange-500/20 transition-all active:scale-95"
          >
            {uiLang === "id" ? "Masih Belajar" : "Still Learning"}
          </button>
          
          <button 
            onClick={(e) => { e.stopPropagation(); markMastered(); }}
            className="flex-1 py-4 rounded-2xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-500 font-bold hover:bg-emerald-200 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/20 transition-all active:scale-95"
          >
            {uiLang === "id" ? "Sudah Menguasai" : "Mastered It"}
          </button>
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); handleNext(); }}
          disabled={currentIndex === flashcards.length - 1 && isSessionComplete}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <ArrowRight className="w-6 h-6 text-slate-600 dark:text-slate-400" />
        </button>
      </div>

    </div>
  );
}
