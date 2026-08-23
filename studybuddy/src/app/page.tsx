"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "./store/chatStore";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { useGoogleCalendarToken } from "@/lib/useGoogleCalendarToken";
import CalendarConnectButton from "@/components/CalendarConnectButton";
import AudioQuiz from "@/components/AudioQuiz";
import FlashcardMode from "@/components/FlashcardMode";

import { 
  Volume2, 
  VolumeX, 
  Mic, 
  Sparkles,
  Plus,
  Trash2,
  Upload,
  Book,
  X,
  LayoutDashboard,
  MessageSquare,
  Award,
  Trophy,
  History,
  HelpCircle,
  LogOut,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  FileText,
  Menu,
  Settings
} from "lucide-react";

const translations = {
  id: {
    dashboard: "Dashboard",
    learningTools: "Learning Tools",
    flashcards: "Flashcards",
    quizzes: "Practice Quizzes",
    studyHistory: "Riwayat Belajar",
    helpCenter: "Pusat Bantuan",
    logout: "Keluar Akun",
    pustakaMateri: "📚 Pustaka Materi",
    tambahMateri: "Tambah Materi Latihan",
    kosongMateri: "Materi masih kosong. Tekan + untuk menyalin materi Cambridge/IB atau SAT.",
    batalFokus: "Batal Fokus",
    modeBicara: "Mode Bicara Suara",
    tekanBicara: "Tekan untuk Berbicara",
    sedangMendengar: "StudyBuddy sedang mendengarkan...",
    siapMembantu: "StudyBuddy siap membantumu belajar lisan.",
    mulaiBicara: "Mulai Berbicara",
    pelajaranSaatIni: "Pelajaran Saat Ini",
    jedaSuara: "Jeda Suara",
    putarSuara: "Putar Suara",
    bisukan: "Bisukan Audio",
    aktifkan: "Aktifkan Audio",
    transkrip: "Transkrip",
    gunakanTeks: "Gunakan Teks Input",
    gunakanSuara: "Gunakan Suara Saja",
    ketikPertanyaan: "Ketik pertanyaanmu di sini...",
    kirim: "Kirim",
    riwayatObrolan: "Riwayat Obrolan Belajar",
    belumAdaRiwayat: "Belum ada riwayat diskusi.",
    belumAdaObrolan: "Belum ada pembicaraan lisan. Silakan klik tombol **Mulai Berbicara** di sebelah kiri atau gunakan tombol prompt cepat di atas.",
    pendidikan: "Tingkat Pendidikan",
    sapaan: "Halo",
    siapBelajar: "Siap belajar kurikulum global hari ini?",
    deskripsiBelajar: "StudyBuddy menggunakan sensor suara interaktif dan sistem pembaca otomatis (Text-to-Speech) untuk membantumu belajar Cambridge/IB & SAT dengan mudah. Pilih menu Learning Tools untuk memulai diskusi lisan.",
    sesiDiskusi: "Sesi Diskusi Aktif",
    riwayatDiskusiDesc: "Riwayat percakapan belajarmu.",
    dokumenTerunggah: "Dokumen Terunggah",
    pustakaMateriDesc: "Pustaka materi belajar kustom RAG.",
    akurasiKuis: "Akurasi Kuis Lisan",
    penguasaanMateriDesc: "Tingkat penguasaan materi belajarmu."
  },
  en: {
    dashboard: "Dashboard",
    learningTools: "Learning Tools",
    flashcards: "Flashcards",
    quizzes: "Practice Quizzes",
    studyHistory: "Study History",
    helpCenter: "Help Center",
    logout: "Log Out",
    pustakaMateri: "📚 Study Library",
    tambahMateri: "Add Study Material",
    kosongMateri: "Material library is empty. Click + to copy Cambridge/IB or SAT material.",
    batalFokus: "Clear Focus",
    modeBicara: "Voice Chat Mode",
    tekanBicara: "Tap to Speak",
    sedangMendengar: "StudyBuddy is listening...",
    siapMembantu: "StudyBuddy is ready to help you study verbally.",
    mulaiBicara: "Start Speaking",
    pelajaranSaatIni: "Current Lesson",
    jedaSuara: "Pause Audio",
    putarSuara: "Play Audio",
    bisukan: "Mute Audio",
    aktifkan: "Unmute Audio",
    transkrip: "Transcript",
    gunakanTeks: "Use Text Input",
    gunakanSuara: "Use Voice Only",
    ketikPertanyaan: "Type your question here...",
    kirim: "Send",
    riwayatObrolan: "Study Chat History",
    belumAdaRiwayat: "No study history found.",
    belumAdaObrolan: "No voice conversation yet. Click the **Start Speaking** button on the left or use the quick prompt chips above.",
    pendidikan: "Education Level",
    sapaan: "Hello",
    siapBelajar: "Ready for global learning today?",
    deskripsiBelajar: "StudyBuddy uses interactive voice sensors and an automatic text-to-speech reader to make learning Cambridge/IB & SAT easy. Choose Learning Tools to start verbal discussions.",
    sesiDiskusi: "Active Study Sessions",
    riwayatDiskusiDesc: "Your learning conversation history.",
    dokumenTerunggah: "Uploaded Documents",
    pustakaMateriDesc: "Custom RAG study material library.",
    akurasiKuis: "Verbal Quiz Accuracy",
    penguasaanMateriDesc: "Your study material mastery level."
  }
};

const mapEduLevel = (level: string) => {
  if (level === "SD") return "IGCSE";
  if (level === "SMP") return "A-Levels";
  if (level === "SMA") return "IB Diploma";
  if (level === "Kuliah") return "SAT Prep";
  return level;
};

export default function Page() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Active Menu Tab
  const [activeTab, setActiveTab] = useState<"dashboard" | "learning_tools" | "flashcards" | "quizzes" | "history">("learning_tools");

  // Bilingual state
  const [uiLang, setUiLang] = useState<"id" | "en">("id");

  // Sidebar collapsed state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Custom Accessibility States
  const [isHighContrast, setIsHighContrast] = useState(false);
  const [textSize, setTextSize] = useState<"normal" | "large" | "extra-large">("normal");
  
  // Speech synthesis states
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isAutoSpeakEnabled, setIsAutoSpeakEnabled] = useState(false); // Audio TIDAK auto-play saat halaman dibuka
  const [speechRate, setSpeechRate] = useState(1); // 0.75, 1, 1.5

  // Simulated audio player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const playTimerRef = useRef<any>(null);

  // Input states
  const [input, setInput] = useState("");
  const [isInputListening, setIsInputListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Materials states
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newMaterialTitle, setNewMaterialTitle] = useState("");
  const [newMaterialContent, setNewMaterialContent] = useState("");
  const [isSubmittingMaterial, setIsSubmittingMaterial] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [progressList, setProgressList] = useState<any[]>([]);

  const loadProgress = async () => {
    try {
      const res = await fetch("/api/material/progress");
      const data = await res.json();
      if (res.ok && data.progressList) {
        setProgressList(data.progressList);
      }
    } catch (err) {
      console.error("Gagal memuat progres materi:", err);
    }
  };

  useEffect(() => {
    const handleProgressUpdate = () => {
      loadProgress();
    };
    window.addEventListener("studybuddy_progress_updated", handleProgressUpdate);
    return () => {
      window.removeEventListener("studybuddy_progress_updated", handleProgressUpdate);
    };
  }, []);

  const {
    messages,
    chats,
    currentChatId,
    isLoading,
    loadMessages,
    loadChats,
    createNewChat,
    sendMessage,
    setCurrentChatId
  } = useChatStore();

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Check Auth & Preferences
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedLang = localStorage.getItem("studybuddy_lang") as "id" | "en";
        if (savedLang) setUiLang(savedLang);

        const res = await fetch("/api/auth/me");
        const data = await res.json();
        
        if (res.ok && data.loggedIn) {
          setUser(data.user);
          
          // Apply database preferences if they exist
          if (data.preferences) {
            const p = data.preferences;
            if (p.textSize) setTextSize(p.textSize);
            if (p.highContrast) {
              setIsHighContrast(true);
              document.documentElement.classList.add("high-contrast");
            }
            if (p.autoRead !== undefined) setIsAutoSpeakEnabled(p.autoRead);
            if (p.speechRate) {
              const rateVal = parseFloat(p.speechRate.replace("x", ""));
              setSpeechRate(isNaN(rateVal) ? 1 : rateVal);
            }
          }
          
          await loadChats();
          await loadMaterials();
          await loadProgress();
        } else {
          router.push("/login");
        }
      } catch (err) {
        console.error("Auth verify failed:", err);
        router.push("/login");
      } finally {
        setCheckingAuth(false);
      }
    };
    checkAuth();
  }, [router, loadChats]);

  // Load browser speech synthesis voices
  const loadVoices = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const allVoices = window.speechSynthesis.getVoices();
      setVoices(allVoices);
      
      const savedVoice = localStorage.getItem("studybuddy_voice");
      if (savedVoice) {
        setSelectedVoiceURI(savedVoice);
      } else {
        const defaultIdVoice = allVoices.find(
          (v) => 
            v.lang.toLowerCase() === "id-id" || 
            v.lang.toLowerCase().includes("indonesia") || 
            v.lang.toLowerCase().startsWith("id")
        );
        if (defaultIdVoice) {
          setSelectedVoiceURI(defaultIdVoice.voiceURI);
        }
      }
    }
  };

  // Initialize Web Speech API & load settings
  useEffect(() => {
    loadVoices();
    if (typeof window !== "undefined") {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.lang = "id-ID";
        rec.continuous = false;
        rec.interimResults = false;
        rec.maxAlternatives = 1;

        rec.onstart = () => {
          setIsInputListening(true);
        };

        rec.onend = () => {
          setIsInputListening(false);
        };

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          
          // Auto-send when speech ends for a fluid hands-free experience
          if (transcript.trim()) {
            setTimeout(() => {
              const submitBtn = document.getElementById("send-btn");
              if (submitBtn) submitBtn.click();
            }, 600);
          }
        };

        rec.onerror = (err: any) => {
          console.error("Speech input error:", err);
          setIsInputListening(false);
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  // Text-to-Speech (TTS)
  const speakText = (text: string, force: boolean = false) => {
    if (isMuted || (!isAutoSpeakEnabled && !force)) return;
    
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      
      const cleanText = text
        .replace(/[#*`_\-~]/g, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = speechRate;

      // Select active voice
      const voicesList = window.speechSynthesis.getVoices();
      let activeVoice = voicesList.find((v) => v.voiceURI === selectedVoiceURI);

      if (!activeVoice) {
        activeVoice = voicesList.find(
          (v) => 
            v.lang.toLowerCase() === "id-id" || 
            v.lang.toLowerCase().includes("indonesia") || 
            v.lang.toLowerCase().startsWith("id")
        );
      }

      if (activeVoice) {
        utterance.voice = activeVoice;
        utterance.lang = activeVoice.lang;
      } else {
        utterance.lang = "id-ID";
      }

      // Hook up simulated progress bar
      utterance.onstart = () => {
        setIsPlaying(true);
        const wordCount = cleanText.split(/\s+/).length;
        // Rata-rata membaca 130 kata per menit (wpm), dikali tingkat kecepatan
        const estimatedDurationSeconds = Math.max(
          Math.ceil((wordCount / 130) * 60 / speechRate), 
          3
        );
        
        setTotalTime(estimatedDurationSeconds);
        setCurrentTime(0);

        if (playTimerRef.current) clearInterval(playTimerRef.current);
        playTimerRef.current = setInterval(() => {
          setCurrentTime((prev) => {
            if (prev >= estimatedDurationSeconds) {
              clearInterval(playTimerRef.current);
              setIsPlaying(false);
              return estimatedDurationSeconds;
            }
            return prev + 1;
          });
        }, 1000);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        if (playTimerRef.current) clearInterval(playTimerRef.current);
      };

      utterance.onerror = () => {
        setIsPlaying(false);
        if (playTimerRef.current) clearInterval(playTimerRef.current);
      };

      window.speechSynthesis.speak(utterance);
    }
  };

  // Check new messages to auto read
  useEffect(() => {
    if (messages.length > 0 && isAutoSpeakEnabled) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === "ai" && !isInputListening) {
        speakText(lastMsg.content, false);
      }
    }
  }, [messages, isAutoSpeakEnabled]);

  // Load Custom Materials List
  const loadMaterials = async () => {
    try {
      const res = await fetch("/api/material/list");
      const data = await res.json();
      if (res.ok && data.materials) {
        setMaterials(data.materials);
      }
    } catch (err) {
      console.error("Gagal memuat pustaka materi:", err);
    }
  };

  // Format Time Helper (MM:SS)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Simulated player control
  const handlePlayPause = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      if (window.speechSynthesis.speaking) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          setIsPlaying(true);
        } else {
          window.speechSynthesis.pause();
          setIsPlaying(false);
        }
      } else if (messages.length > 0) {
        // Play last AI message
        const lastAIMsg = [...messages].reverse().find((m) => m.role === "ai");
        if (lastAIMsg) speakText(lastAIMsg.content, true);
      }
    }
  };

  const handleRewind = () => {
    setCurrentTime((prev) => Math.max(0, prev - 10));
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Untuk rewind asli, kita ulang ucapannya dari awal
      const lastAIMsg = [...messages].reverse().find((m) => m.role === "ai");
      if (lastAIMsg) speakText(lastAIMsg.content, true);
    }
  };

  const handleForward = () => {
    setCurrentTime((prev) => Math.min(totalTime, prev + 10));
  };

  // Mute audio
  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
    if (!isMuted && typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    }
  };

  // Send Message Flow
  const handleSendMessage = async () => {
    if (!input.trim()) return;

    let chatId = currentChatId;
    if (!chatId) {
      chatId = await createNewChat();
      if (chatId) {
        setCurrentChatId(chatId);
      } else {
        alert("Gagal membuat sesi diskusi baru");
        return;
      }
    }

    const educationPrefix = user?.educationLevel ? `[Halo, aku di tingkat: ${mapEduLevel(user.educationLevel)}]\n` : '';
    const messageWithEducation = educationPrefix + input;

    await sendMessage(
      messageWithEducation,
      chatId!,
      selectedMaterialId ? parseInt(selectedMaterialId) : null,
      uiLang
    );
    setInput("");
  };

  // Quick prompt cards click
  const handleQuickPrompt = (promptText: string) => {
    setInput(promptText);
    setTimeout(() => {
      handleSendMessage();
    }, 100);
  };

  // Toggle mic STT
  const toggleInputSpeech = () => {
    if (isInputListening) {
      recognitionRef.current?.stop();
    } else {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      try {
        recognitionRef.current?.start();
      } catch (err) {
        console.error("Gagal start speech recognition:", err);
      }
    }
  };

  // File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFile(file);
    if (!newMaterialTitle) {
      setNewMaterialTitle(file.name.replace(/\.[^/.]+$/, ""));
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase();
    if (fileExt === "txt") {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setNewMaterialContent(text);
      };
      reader.readAsText(file);
    } else {
      setNewMaterialContent(`[Berkas terunggah: ${file.name} - Konten teks akan diproses secara otomatis oleh server]`);
    }
  };

  // Submit Material
  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaterialTitle.trim() || !newMaterialContent.trim()) return;

    setIsSubmittingMaterial(true);
    try {
      let res;
      if (uploadedFile) {
        const formData = new FormData();
        const renamedFile = new File([uploadedFile], newMaterialTitle + "." + uploadedFile.name.split(".").pop(), { type: uploadedFile.type });
        formData.append("file", renamedFile);
        res = await fetch("/api/material/add", {
          method: "POST",
          body: formData
        });
      } else {
        res = await fetch("/api/material/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newMaterialTitle,
            content: newMaterialContent
          })
        });
      }

      if (res.ok) {
        setNewMaterialTitle("");
        setNewMaterialContent("");
        setUploadedFile(null);
        setIsUploadModalOpen(false);
        await loadMaterials();
        alert("✅ Materi berhasil ditambahkan ke pustaka!");
      } else {
        let errMsg = "Terjadi kesalahan saat memproses materi.";
        try {
          const errData = await res.json();
          errMsg = errData.error || errMsg;
        } catch (_) {
          try {
            const rawText = await res.text();
            if (rawText && rawText.length < 150) {
              errMsg = rawText;
            }
          } catch (_) {}
        }
        alert(`❌ Gagal menyimpan materi: ${errMsg}`);
      }
    } catch (err) {
      console.error(err);
      alert("❌ Terjadi kesalahan koneksi.");
    } finally {
      setIsSubmittingMaterial(false);
    }
  };

  // Delete Material
  const handleDeleteMaterial = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Hapus materi ini dari pustaka?")) return;

    try {
      const res = await fetch("/api/material/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });

      if (res.ok) {
        if (selectedMaterialId === id.toString()) setSelectedMaterialId("");
        await loadMaterials();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Select chat from history
  const handleSelectChat = async (chatId: number) => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setCurrentChatId(chatId);
    await loadMessages(chatId);
  };

  // Logout
  const handleLogout = async () => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        localStorage.removeItem("studybuddy_user");
        router.push("/login");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // High contrast override
  const toggleHighContrast = () => {
    setIsHighContrast(!isHighContrast);
    if (!isHighContrast) {
      document.documentElement.classList.add("high-contrast");
    } else {
      document.documentElement.classList.remove("high-contrast");
    }
  };

  const cycleTextSize = () => {
    if (textSize === "normal") setTextSize("large");
    else if (textSize === "large") setTextSize("extra-large");
    else setTextSize("normal");
  };

  const getTextSizeClass = () => {
    if (textSize === "large") return "text-lg md:text-xl";
    if (textSize === "extra-large") return "text-xl md:text-2xl font-bold";
    return "text-sm md:text-base";
  };

  const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedVoiceURI(value);
    localStorage.setItem("studybuddy_voice", value);
  };

  // Auto-scroll messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Loading Screen
  if (checkingAuth) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#FAF8FF] dark:bg-slate-950">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex w-full h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      
      {/* Sidebar: Dashboard Navigation */}
      <div className={`${isSidebarCollapsed ? "w-20" : "w-80"} border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shadow-sm transition-all duration-300`}>
        
        {/* Logo Section */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2">
            <img src="/logo SB.png" alt="StudyBuddy Logo" className="h-9 w-11 object-contain" />
            {!isSidebarCollapsed && (
              <span className="font-extrabold text-xl text-blue-600 dark:text-blue-400 tracking-tight">StudyBuddy AI</span>
            )}
          </div>
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-all"
            title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
        {!isSidebarCollapsed && (
          <div className="px-5 py-1 pt-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              {uiLang === "id" ? "Kurikulum Cambridge / IB" : "Cambridge / IB Curriculum"}
            </span>
          </div>
        )}

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "dashboard"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
            title={isSidebarCollapsed ? translations[uiLang].dashboard : undefined}
          >
            <LayoutDashboard className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].dashboard}</span>}
          </button>

          <button
            onClick={() => setActiveTab("learning_tools")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "learning_tools"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
            title={isSidebarCollapsed ? translations[uiLang].learningTools : undefined}
          >
            <Volume2 className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].learningTools}</span>}
          </button>

          <button
            onClick={() => setActiveTab("flashcards")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "flashcards"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
            title={isSidebarCollapsed ? translations[uiLang].flashcards : undefined}
          >
            <Sparkles className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].flashcards}</span>}
          </button>

          <button
            onClick={() => setActiveTab("quizzes")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "quizzes"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
            title={isSidebarCollapsed ? translations[uiLang].quizzes : undefined}
          >
            <Award className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].quizzes}</span>}
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "history"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
            title={isSidebarCollapsed ? translations[uiLang].studyHistory : undefined}
          >
            <History className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].studyHistory}</span>}
          </button>

          {/* Pustaka Materi List in Sidebar */}
          <div className="mt-6 flex flex-col border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex justify-between items-center px-4 mb-2">
              {!isSidebarCollapsed && (
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {translations[uiLang].pustakaMateri}
                </span>
              )}
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800 rounded-lg transition-all mx-auto"
                title={translations[uiLang].tambahMateri}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full px-2">
              {materials.length === 0 ? (
                !isSidebarCollapsed && (
                  <p className="text-center text-xs text-slate-450 mt-3 px-4 leading-relaxed">
                    {translations[uiLang].kosongMateri}
                  </p>
                )
              ) : (
                materials.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => {
                      setSelectedMaterialId(selectedMaterialId === m.id.toString() ? "" : m.id.toString());
                    }}
                    className={`group w-full text-left p-3 mb-1 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                      isSidebarCollapsed ? "justify-center" : ""
                    } ${
                      selectedMaterialId === m.id.toString()
                        ? 'bg-emerald-50 border-emerald-250 dark:bg-emerald-950/20 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-100 font-bold'
                        : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                    title={isSidebarCollapsed ? m.title : undefined}
                  >
                    <div className="flex items-center gap-2 overflow-hidden mr-2">
                      <Book className="w-3.5 h-3.5 flex-shrink-0 text-slate-450 group-hover:text-emerald-500" />
                      {!isSidebarCollapsed && <span className="text-xs truncate font-bold">{m.title}</span>}
                    </div>
                    {!isSidebarCollapsed && (
                      <button
                        onClick={(e) => handleDeleteMaterial(m.id, e)}
                        className="p-1 hover:bg-red-50 hover:text-red-500 rounded-md text-slate-400 dark:hover:bg-slate-800 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-850 flex flex-col gap-1.5">
          <button 
            onClick={() => router.push("/setup")}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all"
            title={uiLang === "id" ? "Pengaturan Tutor" : "Tutor Settings"}
          >
            <Settings className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{uiLang === "id" ? "Pengaturan Tutor" : "Tutor Settings"}</span>}
          </button>

          <button 
            onClick={() => {
              alert(uiLang === "id" ? "Pusat Bantuan dibuka!" : "Help Center opened!");
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-605 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all"
            title={isSidebarCollapsed ? translations[uiLang].helpCenter : undefined}
          >
            <HelpCircle className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].helpCenter}</span>}
          </button>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
            aria-label="Keluar dari akun Anda"
            title={isSidebarCollapsed ? translations[uiLang].logout : undefined}
          >
            <LogOut className="w-4.5 h-4.5" />
            {!isSidebarCollapsed && <span>{translations[uiLang].logout}</span>}
          </button>
        </div>
      </div>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
        
        {/* Header Toolbar (Accessibility & Voice Selection) */}
        <header className="flex justify-between items-center px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          
          {/* User Sapaan & Calendar Integrations */}
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-extrabold text-slate-800 dark:text-white">
                {translations[uiLang].sapaan}, {user?.name || "Teman Belajar"}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                {translations[uiLang].pendidikan}: {mapEduLevel(user?.educationLevel || "IGCSE")}
              </span>
            </div>
            <CalendarConnectButton />
          </div>

          {/* Accessibility Settings & Voice Selectors */}
          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <button
              onClick={() => {
                const nextLang = uiLang === "id" ? "en" : "id";
                setUiLang(nextLang);
                localStorage.setItem("studybuddy_lang", nextLang);
              }}
              className="px-3 py-1.5 border border-slate-250 dark:border-slate-800 bg-[#FAF8FF] dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-450 transition-all active:scale-95 shadow-xs"
              title={uiLang === "id" ? "Switch to English" : "Ubah ke Bahasa Indonesia"}
            >
              🌐 {uiLang === "id" ? "EN" : "ID"}
            </button>

            {/* Auto Read Toggle */}
            <button
              onClick={() => {
                const nextVal = !isAutoSpeakEnabled;
                setIsAutoSpeakEnabled(nextVal);
                if (!nextVal && typeof window !== "undefined" && window.speechSynthesis) {
                  window.speechSynthesis.cancel();
                }
              }}
              className={`p-2 border rounded-xl transition-all ${
                isAutoSpeakEnabled 
                  ? "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 font-extrabold" 
                  : "border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-650 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              }`}
              title={isAutoSpeakEnabled ? (uiLang === "id" ? "Matikan Auto-Read" : "Disable Auto-Read") : (uiLang === "id" ? "Aktifkan Auto-Read" : "Enable Auto-Read")}
            >
              {isAutoSpeakEnabled ? <Volume2 className="w-4 h-4 text-blue-500" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Voice Accent Selector */}
            {voices.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedVoiceURI}
                  onChange={handleVoiceChange}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none max-w-[140px] md:max-w-[180px] truncate"
                  title="Pilih logat suara Bahasa Indonesia terbaik"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Accessibility features removed */}
          </div>
        </header>

        {/* Dynamic Panels */}
        
        {/* 1. DASHBOARD TAB */}
        {activeTab === "dashboard" && (() => {
          const totalProgress = materials.length > 0 
            ? materials.reduce((acc, m) => {
                const progressRecord = progressList.find(p => p.materialId === m.id);
                return acc + (progressRecord ? progressRecord.progress : 0);
              }, 0)
            : 0;
          const averageProgress = materials.length > 0 ? totalProgress / materials.length : 0;

          return (
            <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-6 max-w-4xl mx-auto w-full">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-center gap-6">
                <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600">
                  <Sparkles className="w-10 h-10" />
                </div>
                <div className="flex-1 flex flex-col gap-1 text-center md:text-left">
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">{translations[uiLang].siapBelajar}</h2>
                  <p className="text-sm text-slate-550 dark:text-slate-450 leading-relaxed">
                    {translations[uiLang].deskripsiBelajar}
                  </p>
                </div>
              </div>

              {/* Statistik Quick Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                  <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{chats.length}</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">{translations[uiLang].sesiDiskusi}</span>
                  <span className="text-xs text-slate-400">{translations[uiLang].riwayatDiskusiDesc}</span>
                </div>
                
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{materials.length}</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">{translations[uiLang].dokumenTerunggah}</span>
                  <span className="text-xs text-slate-400">{translations[uiLang].pustakaMateriDesc}</span>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                  <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
                    {materials.length > 0 ? `${Math.round(averageProgress)}%` : "0%"}
                  </span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">
                    {uiLang === "id" ? "Rata-rata Penguasaan" : "Average Mastery"}
                  </span>
                  <span className="text-xs text-slate-400">{translations[uiLang].penguasaanMateriDesc}</span>
                </div>
              </div>

              {/* Pelacak Kemajuan Subject Belajar */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-855 dark:text-white flex items-center gap-2">
                    <Trophy className="w-4.5 h-4.5 text-orange-500" />
                    {uiLang === "id" ? "Pelacak Kemajuan & Penguasaan Subjek" : "Subject Progress & Mastery Tracker"}
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400">
                    {materials.length} {uiLang === "id" ? "Subjek Terdaftar" : "Subjects Registered"}
                  </span>
                </div>

                {materials.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {uiLang === "id" 
                        ? "Belum ada subjek materi terunggah. Silakan unggah dokumen di sidebar untuk memulai." 
                        : "No subjects uploaded yet. Please upload files in the sidebar to start tracking progress."}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {materials.map((m) => {
                      const progressRecord = progressList.find(p => p.materialId === m.id);
                      const progressVal = progressRecord ? progressRecord.progress : 0;
                      const scoreVal = progressRecord ? progressRecord.score : 0;
                      const feedbackText = progressRecord ? progressRecord.feedback : "";

                      return (
                        <div key={m.id} className="p-4 border border-slate-150 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 flex flex-col gap-3">
                          <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                              <span className="text-xs font-extrabold text-slate-800 dark:text-white">{m.title}</span>
                              <span className="text-[10px] text-slate-450 mt-0.5">
                                {uiLang === "id" ? "Terakhir dipelajari: " : "Last studied: "}
                                {progressRecord ? new Date(progressRecord.lastStudied).toLocaleDateString() : (uiLang === "id" ? "Belum dimulai" : "Not started")}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              {scoreVal > 0 && (
                                <span className="text-[9px] font-black text-orange-650 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/20 px-2 py-0.5 rounded-lg">
                                  {scoreVal} pts
                                </span>
                              )}
                              <span className="text-xs font-black text-blue-600 dark:text-blue-400">{progressVal}%</span>
                            </div>
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full h-2 bg-slate-200 dark:bg-slate-850 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                              style={{ width: `${progressVal}%` }}
                            />
                          </div>

                          {/* AI Feedback Box */}
                          {feedbackText && (
                            <div className="mt-1 p-3 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-xl text-[11px] text-slate-650 dark:text-slate-350 leading-relaxed shadow-3xs">
                              <strong className="text-slate-800 dark:text-white block mb-0.5">📝 Evaluasi Tutor AI:</strong>
                              {feedbackText}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          );
        })()}

        {/* 2. LEARNING TOOLS TAB (Voice-to-Voice AI) */}
        {activeTab === "learning_tools" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* Top Prompt Chips */}
            <div className="px-6 py-3 flex gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-x-auto">
              {(uiLang === "id"
                ? ["Jelaskan Lebih Sederhana", "Berikan Contoh", "Ajukan Soal", "Ringkas Materi"]
                : ["Explain Simpler", "Give Example", "Ask SAT Practice Question", "Summarize Material"]
              ).map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleQuickPrompt(chip)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#F2F3FF] dark:bg-slate-800 text-blue-600 dark:text-blue-400 hover:bg-[#E2E5FF] dark:hover:bg-slate-750 transition-all flex-shrink-0 active:scale-95 border border-[#C3C6D7] dark:border-slate-700"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Dynamic Grounding Indicator */}
            {selectedMaterialId && (
              <div className="px-6 py-2 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-450 border-b border-emerald-200 dark:border-emerald-900/30 text-xs font-bold flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>{uiLang === "id" ? "Sedang berlatih materi:" : "Practicing material:"} <strong>{materials.find(m => m.id.toString() === selectedMaterialId)?.title}</strong></span>
                </div>
                <button onClick={() => setSelectedMaterialId("")} className="text-emerald-600 hover:underline">
                  {translations[uiLang].batalFokus}
                </button>
              </div>
            )}
            
            {/* Bento Main Panel: Full-width Chat Area */}
            <div className="flex-1 flex flex-col p-6 overflow-hidden max-w-4xl mx-auto w-full">
              
              {/* Main Chat Bento Box */}
              <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col overflow-hidden relative">
                
                {/* Header Transkrip + Compact Inline Audio Player */}
                <div className="px-5 py-3.5 border-b border-slate-150 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <span className="font-extrabold text-sm text-slate-800 dark:text-white">
                      {translations[uiLang].transkrip}: {uiLang === "id" ? "Materi" : "Topic"} {selectedMaterialId ? materials.find(m => m.id.toString() === selectedMaterialId)?.title : (uiLang === "id" ? "Umum" : "General")}
                    </span>
                  </div>

                  {/* Compact Audio Controls Widget */}
                  <div className="flex items-center gap-3 bg-white dark:bg-slate-855 px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xs">
                    <button
                      onClick={handleRewind}
                      className="p-1 text-slate-500 hover:text-slate-800 dark:text-slate-450 dark:hover:text-slate-200 transition-all"
                      title={uiLang === "id" ? "Ulangi 10 Detik" : "Rewind 10s"}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={handlePlayPause}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-white transition-all shadow-sm ${
                        isPlaying ? "bg-blue-500 animate-pulse" : "bg-blue-600 hover:bg-blue-750"
                      }`}
                      title={isPlaying ? translations[uiLang].jedaSuara : translations[uiLang].putarSuara}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 translate-x-[1px]" />}
                    </button>

                    <button
                      onClick={handleForward}
                      className="p-1 text-slate-500 hover:text-slate-850 dark:text-slate-450 dark:hover:text-slate-200 transition-all"
                      title={uiLang === "id" ? "Maju 10 Detik" : "Forward 10s"}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-[9px] font-bold text-slate-400 select-none">
                      {formatTime(currentTime)} / {formatTime(totalTime)}
                    </span>

                    <button
                      onClick={handleMuteToggle}
                      className={`p-1 rounded-md transition-all ${
                        isMuted 
                          ? "text-red-500 hover:text-red-600 bg-red-50 dark:bg-red-950/20" 
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title={isMuted ? translations[uiLang].aktifkan : translations[uiLang].bisukan}
                    >
                      {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Thin progress line separating header and chat */}
                {totalTime > 0 && (
                  <div className="w-full h-0.5 bg-slate-100 dark:bg-slate-800">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${(currentTime / totalTime) * 100}%` }}
                    />
                  </div>
                )}

                {/* Transkrip Chat Area */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 p-5 space-y-4">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center p-8 mt-12">
                      <p className="text-xs text-slate-450 max-w-xs leading-relaxed">
                        {translations[uiLang].belumAdaObrolan}
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, i) => {
                      const isUser = msg.role === "user";
                      let displayContent = msg.content.replace(/\[Halo, aku di tingkat: (SD|SMP|SMA|Kuliah|IGCSE|A-Levels|IB Diploma|SAT Prep)\]\n?/, '');

                      // Sanitize math string for KaTeX
                      if (!isUser) {
                        displayContent = displayContent
                          .replace(/\\\(/g, '$')
                          .replace(/\\\)/g, '$')
                          .replace(/\\\[/g, '\n$$\n')
                          .replace(/\\\]/g, '\n$$\n')
                          // Pastikan blok begin end yang tidak dibungkus $$ terbungkus
                          .replace(/(?<!\$\$)\s*(\\begin\{[a-z\*]+\}[\s\S]*?\\end\{[a-z\*]+\})\s*(?!\$\$)/g, '\n$$\n$1\n$$\n');
                      }

                      return (
                        <div
                          key={msg.id != null ? `msg-${msg.id}` : `msg-ui-${i}`}
                          className={`flex flex-col w-full ${
                            isUser ? "items-end" : "items-start"
                          }`}
                        >
                          {/* Label pengirim: bahasa yang relevan */}
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 px-1">
                            {isUser
                              ? (uiLang === "id" ? "Kamu 🇮🇩" : "You 🇺🇸")
                              : "StudyBuddy AI 🤖"}
                          </span>

                          <div className={`flex items-start gap-2 ${
                            isUser ? "justify-end flex-row-reverse" : "justify-start flex-row"
                          }`}>
                            {/* Tombol bacakan (hanya untuk AI) */}
                            {!isUser && (
                              <button
                                onClick={() => speakText(displayContent, true)}
                                className="p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 dark:text-slate-500 transition-all flex-shrink-0 self-start mt-0.5"
                                title={uiLang === "id" ? "Bacakan suara" : "Read aloud"}
                              >
                                <Volume2 className="w-3 h-3" />
                              </button>
                            )}

                            {/* Bubble chat: ukuran kompak, max-width sama untuk user & AI */}
                            <div
                              className={`max-w-[65%] px-3.5 py-2 rounded-2xl border ${getTextSizeClass()} leading-relaxed ${
                                isUser
                                  ? "bg-blue-600 border-blue-700 text-white shadow-xs rounded-br-sm"
                                  : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 shadow-xs rounded-bl-sm"
                              }`}
                            >
                              {isUser ? (
                                <p className="text-sm whitespace-pre-wrap break-words m-0">{displayContent}</p>
                              ) : (
                                <div className="prose prose-sm dark:prose-invert max-w-none markdown-content break-words">
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm, remarkMath]}
                                    rehypePlugins={[rehypeKatex]}
                                  >
                                    {displayContent}
                                  </ReactMarkdown>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Floating indicator when speech recognition is active */}
                {isInputListening && (
                  <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 px-4 py-2 rounded-2xl shadow-md flex items-center gap-2.5 z-10 animate-bounce-slow">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                    <span className="text-xs font-bold text-blue-700 dark:text-blue-450">
                      {uiLang === "id" ? "🎙️ Sedang mendengarkan suara Anda..." : "🎙️ Listening to your voice..."}
                    </span>
                  </div>
                )}

                {/* Chat input form (Always visible) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2.5 bg-slate-50 dark:bg-slate-900 shadow-inner items-center"
                >
                  {/* Speech Voice Input Toggle */}
                  <button
                    type="button"
                    onClick={toggleInputSpeech}
                    className={`p-2.5 rounded-xl border transition-all flex-shrink-0 active:scale-95 ${
                      isInputListening
                        ? "bg-red-500 hover:bg-red-650 border-red-650 text-white animate-pulse"
                        : "bg-white dark:bg-slate-800 border-slate-250 dark:border-slate-750 text-slate-650 hover:bg-slate-50 hover:text-blue-650"
                    }`}
                    title={isInputListening ? (uiLang === "id" ? "Berhenti mendengarkan" : "Stop listening") : (uiLang === "id" ? "Kirim lewat suara" : "Speak to write")}
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={translations[uiLang].ketikPertanyaan}
                    className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-800 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  
                  <button
                    type="submit"
                    id="send-btn"
                    disabled={!input.trim()}
                    className="px-4 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-750 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {translations[uiLang].kirim}
                  </button>
                </form>

              </div>

            </div>
          </div>
        )}

        {/* 3. FLASHCARDS TAB (New Memorization Mode) */}
        {activeTab === "flashcards" && (
          <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
            <FlashcardMode materialId={selectedMaterialId} uiLang={uiLang} />
          </div>
        )}

        {/* 4. QUIZZES TAB (Assessment Mode) */}
        {activeTab === "quizzes" && (
          <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <AudioQuiz educationLevel={mapEduLevel(user?.educationLevel || "IGCSE")} currentTopic={uiLang === "id" ? "Latihan Cambridge & SAT" : "Cambridge & SAT Prep Exercises"} />
          </div>
        )}



        {/* 5. HISTORY TAB */}
        {activeTab === "history" && (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 max-w-3xl mx-auto w-full">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">{translations[uiLang].riwayatObrolan}</h2>
            
            <div className="flex flex-col gap-2">
              {chats.length === 0 ? (
                <p className="text-center text-sm text-slate-400 mt-8">{translations[uiLang].belumAdaRiwayat}</p>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => {
                      handleSelectChat(chat.id);
                      setActiveTab("learning_tools");
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-850 transition-all cursor-pointer shadow-xs"
                  >
                    <div className="flex items-center gap-3 overflow-hidden mr-4">
                      <MessageSquare className="w-5 h-5 text-blue-500 flex-shrink-0" />
                      <div className="flex flex-col overflow-hidden gap-0.5">
                        <span className="font-extrabold text-sm text-slate-800 dark:text-white truncate">
                          {chat.title}
                        </span>
                        {chat.last_message && (
                          <span className="text-xs text-slate-450 dark:text-slate-500 truncate block">
                            {chat.last_message}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* DIALOG POPUP: TAMBAH MATERI BELAJAR */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-205">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <h3 className="font-bold text-slate-850 dark:text-white text-sm flex items-center gap-1.5">
                <Book className="w-4 h-4 text-blue-500" />
                {translations[uiLang].tambahMateri}
              </h3>
              <button 
                onClick={() => {
                  setNewMaterialTitle("");
                  setNewMaterialContent("");
                  setIsUploadModalOpen(false);
                }}
                className="p-1 text-slate-450 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddMaterial} className="p-4 space-y-4">
              {/* File Uploader */}
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 rounded-xl p-4 text-center cursor-pointer transition-all relative">
                <input 
                  type="file" 
                  accept=".txt,.pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation" 
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-350 block">
                  {uiLang === "id" ? "Unggah Dokumen (PDF, Word, PPTX, TXT)" : "Upload Document (PDF, Word, PPTX, TXT)"}
                </span>
                <span className="text-[10px] text-slate-450 mt-1 block leading-relaxed">
                  {uiLang === "id" 
                    ? "Seret file ke sini atau klik untuk memilih file. Konten teks akan diproses secara otomatis oleh Tutor AI." 
                    : "Drag file here or click to choose. Text content will be processed automatically by AI Tutor."}
                </span>
              </div>

              {/* Title Input */}
              <div className="space-y-1">
                <label htmlFor="mat-title" className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  {uiLang === "id" ? "Judul Materi:" : "Material Title:"}
                </label>
                <input 
                  id="mat-title"
                  type="text" 
                  value={newMaterialTitle}
                  onChange={(e) => setNewMaterialTitle(e.target.value)}
                  placeholder={uiLang === "id" ? "Misal: Ringkasan Trigonometri SAT" : "e.g., SAT Trigonometry Notes"}
                  className="w-full border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Text Area Content */}
              <div className="space-y-1">
                <label htmlFor="mat-content" className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  {uiLang === "id" ? "Isi Konten Materi:" : "Material Text Content:"}
                </label>
                <textarea 
                  id="mat-content"
                  rows={6}
                  value={newMaterialContent}
                  onChange={(e) => setNewMaterialContent(e.target.value)}
                  placeholder={uiLang === "id" ? "Tempelkan teks di sini..." : "Paste material text here..."}
                  className="w-full border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setNewMaterialTitle("");
                    setNewMaterialContent("");
                    setIsUploadModalOpen(false);
                  }}
                  className="px-4 py-2 border border-slate-250 dark:border-slate-800 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-350 hover:bg-slate-105 dark:hover:bg-slate-800 transition-all"
                >
                  {uiLang === "id" ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMaterial || !newMaterialTitle.trim() || !newMaterialContent.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white rounded-xl font-bold text-xs transition-all shadow-sm active:scale-95"
                >
                  {isSubmittingMaterial ? (uiLang === "id" ? "Menyimpan..." : "Saving...") : (uiLang === "id" ? "Simpan Materi" : "Save Material")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
