"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "./store/chatStore";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useGoogleCalendarToken } from "@/lib/useGoogleCalendarToken";
import CalendarConnectButton from "@/components/CalendarConnectButton";
import AudioQuiz from "@/components/AudioQuiz";

import { 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  Accessibility, 
  Type, 
  Sparkles,
  BookOpen,
  Plus,
  Trash2,
  Upload,
  Book,
  X,
  LayoutDashboard,
  MessageSquare,
  Award,
  History,
  HelpCircle,
  LogOut,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  FileText
} from "lucide-react";

export default function Page() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Active Menu Tab
  const [activeTab, setActiveTab] = useState<"dashboard" | "learning_tools" | "flashcards" | "history">("learning_tools");
  
  // Custom Accessibility States
  const [isHighContrast, setIsHighContrast] = useState(false);
  const [textSize, setTextSize] = useState<"normal" | "large" | "extra-large">("normal");
  
  // Speech synthesis states
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isAutoSpeakEnabled, setIsAutoSpeakEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState(1); // 0.75, 1, 1.5

  // Simulated audio player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const playTimerRef = useRef<any>(null);

  // Input states
  const [input, setInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false); // Inclusive toggle
  const [isInputListening, setIsInputListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Materials states
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newMaterialTitle, setNewMaterialTitle] = useState("");
  const [newMaterialContent, setNewMaterialContent] = useState("");
  const [isSubmittingMaterial, setIsSubmittingMaterial] = useState(false);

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
  const speakText = (text: string) => {
    if (isMuted || !isAutoSpeakEnabled) return;
    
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
        speakText(lastMsg.content);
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
        if (lastAIMsg) speakText(lastAIMsg.content);
      }
    }
  };

  const handleRewind = () => {
    setCurrentTime((prev) => Math.max(0, prev - 10));
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Untuk rewind asli, kita ulang ucapannya dari awal
      const lastAIMsg = [...messages].reverse().find((m) => m.role === "ai");
      if (lastAIMsg) speakText(lastAIMsg.content);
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

    const educationPrefix = user?.educationLevel ? `[Halo, aku di tingkat: ${user.educationLevel}]\n` : '';
    const messageWithEducation = educationPrefix + input;

    await sendMessage(
      messageWithEducation,
      chatId!,
      selectedMaterialId ? parseInt(selectedMaterialId) : null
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

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setNewMaterialContent(text);
      if (!newMaterialTitle) {
        setNewMaterialTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    };
    reader.readAsText(file);
  };

  // Submit Material
  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaterialTitle.trim() || !newMaterialContent.trim()) return;

    setIsSubmittingMaterial(true);
    try {
      const res = await fetch("/api/material/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newMaterialTitle,
          content: newMaterialContent
        })
      });

      if (res.ok) {
        setNewMaterialTitle("");
        setNewMaterialContent("");
        setIsUploadModalOpen(false);
        await loadMaterials();
        alert("✅ Materi berhasil ditambahkan ke pustaka!");
      } else {
        alert("❌ Gagal menyimpan materi.");
      }
    } catch (err) {
      console.error(err);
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
      <div className="w-80 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shadow-sm">
        
        {/* Logo Section */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <img src="/logo SB.png" alt="StudyBuddy Logo" className="h-9 w-11 object-contain" />
            <span className="font-extrabold text-xl text-blue-600 dark:text-blue-400 tracking-tight">StudyBuddy AI</span>
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Edisi Inklusif</span>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "dashboard"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
          >
            <LayoutDashboard className="w-4.5 h-4.5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab("learning_tools")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "learning_tools"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
          >
            <Volume2 className="w-4.5 h-4.5" />
            <span>Learning Tools</span>
          </button>

          <button
            onClick={() => setActiveTab("flashcards")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "flashcards"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
          >
            <Award className="w-4.5 h-4.5" />
            <span>Flashcards</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "history"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
          >
            <History className="w-4.5 h-4.5" />
            <span>Study History</span>
          </button>

          {/* Pustaka Materi List in Sidebar */}
          <div className="mt-6 flex flex-col flex-1 border-t border-slate-100 dark:border-slate-800 pt-4 overflow-hidden">
            <div className="flex justify-between items-center px-4 mb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">📚 Pustaka Materi</span>
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800 rounded-lg transition-all"
                title="Tambah Materi Latihan Baru"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <ScrollArea.Root className="flex-1 overflow-hidden">
              <ScrollArea.Viewport className="h-full w-full px-2">
                {materials.length === 0 ? (
                  <p className="text-center text-xs text-slate-450 mt-3 px-4 leading-relaxed">
                    Materi masih kosong. Tekan + untuk menyalin materi dari PDF.
                  </p>
                ) : (
                  materials.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSelectedMaterialId(selectedMaterialId === m.id.toString() ? "" : m.id.toString());
                      }}
                      className={`group w-full text-left p-3 mb-1 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        selectedMaterialId === m.id.toString()
                          ? 'bg-emerald-50 border-emerald-250 dark:bg-emerald-950/20 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-100 font-bold'
                          : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden mr-2">
                        <Book className="w-3.5 h-3.5 flex-shrink-0 text-slate-450 group-hover:text-emerald-500" />
                        <span className="text-xs truncate font-bold">{m.title}</span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteMaterial(m.id, e)}
                        className="p-1 hover:bg-red-50 hover:text-red-500 rounded-md text-slate-400 dark:hover:bg-slate-800 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </ScrollArea.Viewport>
            </ScrollArea.Root>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-850 flex flex-col gap-1.5">
          <button 
            onClick={() => router.push("/setup")}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all"
          >
            <HelpCircle className="w-4.5 h-4.5" />
            <span>Help Center</span>
          </button>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
            aria-label="Keluar dari akun Anda"
          >
            <LogOut className="w-4.5 h-4.5" />
            <span>Log Out</span>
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
                Halo, {user?.name || "Teman Belajar"}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                Tingkat Pendidikan: {user?.educationLevel || "SD"}
              </span>
            </div>
            <CalendarConnectButton />
          </div>

          {/* Accessibility Settings & Voice Selectors */}
          <div className="flex items-center gap-3">
            {/* Voice Accent Selector */}
            {voices.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-blue-500" />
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

            {/* Font Size Adjuster */}
            <button
              onClick={cycleTextSize}
              className="p-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
              title="Perbesar Ukuran Teks"
            >
              <Type className="w-4 h-4 text-slate-600 dark:text-slate-350" />
            </button>

            {/* High Contrast */}
            <button
              onClick={toggleHighContrast}
              className={`p-2 border rounded-xl transition-all ${
                isHighContrast 
                  ? "bg-amber-500 text-black border-amber-600" 
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              title="Mode Kontras Tinggi"
            >
              <Accessibility className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Dynamic Panels */}
        
        {/* 1. DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-6 max-w-4xl mx-auto w-full">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-center gap-6">
              <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600">
                <Sparkles className="w-10 h-10" />
              </div>
              <div className="flex-1 flex flex-col gap-1 text-center md:text-left">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">Siap belajar secara inklusif hari ini?</h2>
                <p className="text-sm text-slate-500 dark:text-slate-450 leading-relaxed">
                  StudyBuddy menggunakan sensor suara interaktif dan sistem pembaca otomatis (Text-to-Speech) untuk membantumu belajar dengan mudah. Pilih menu <strong>Learning Tools</strong> untuk memulai diskusi lisan.
                </p>
              </div>
            </div>

            {/* Statistik Quick Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{chats.length}</span>
                <span className="text-sm font-bold text-slate-800 dark:text-white">Sesi Diskusi Aktif</span>
                <span className="text-xs text-slate-400">Riwayat percakapan belajarmu.</span>
              </div>
              
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{materials.length}</span>
                <span className="text-sm font-bold text-slate-800 dark:text-white">Dokumen Terunggah</span>
                <span className="text-xs text-slate-400">Pustaka materi belajar kustom RAG.</span>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col gap-1">
                <span className="text-2xl font-black text-violet-600 dark:text-violet-400">98%</span>
                <span className="text-sm font-bold text-slate-800 dark:text-white">Akurasi Kuis Lisan</span>
                <span className="text-xs text-slate-400">Tingkat penguasaan materi belajarmu.</span>
              </div>
            </div>
          </div>
        )}

        {/* 2. LEARNING TOOLS TAB (Voice-to-Voice AI) */}
        {activeTab === "learning_tools" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* Top Prompt Chips */}
            <div className="px-6 py-3 flex gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-x-auto">
              {[
                "Jelaskan Lebih Sederhana",
                "Berikan Contoh",
                "Ajukan Soal",
                "Ringkas Materi"
              ].map((chip) => (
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
                  <span>Sedang berlatih materi: <strong>{materials.find(m => m.id.toString() === selectedMaterialId)?.title}</strong></span>
                </div>
                <button onClick={() => setSelectedMaterialId("")} className="text-emerald-600 hover:underline">
                  Batal Fokus
                </button>
              </div>
            )}

            {/* Bento Main Panel: Audio Left / Transcript Right */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 p-6 overflow-hidden">
              
              {/* Sisi Kiri: Mulai Berbicara Mic Card (5 Columns) */}
              <div className="md:col-span-5 flex flex-col gap-6 overflow-y-auto">
                
                {/* Giant Microphone Card */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-6 shadow-xs min-h-[280px]">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Mode Bicara Suara</span>
                  
                  {/* Giant Pulse Circle Button */}
                  <button
                    onClick={toggleInputSpeech}
                    className={`w-28 h-28 rounded-full flex items-center justify-center text-white transition-all shadow-lg active:scale-95 ${
                      isInputListening
                        ? "bg-red-500 hover:bg-red-600 animate-pulse shadow-red-500/20"
                        : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"
                    }`}
                    aria-label={isInputListening ? "Berhenti mendengarkan" : "Mulai berbicara dengan StudyBuddy"}
                  >
                    {isInputListening ? <MicOff className="w-12 h-12" /> : <Mic className="w-12 h-12" />}
                  </button>

                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-slate-800 dark:text-white">
                      {isInputListening ? "Mulai Berbicara" : "Tekan untuk Berbicara"}
                    </span>
                    <span className="text-xs text-slate-400 max-w-[200px]">
                      {isInputListening ? "StudyBuddy sedang mendengarkan..." : "StudyBuddy siap membantumu belajar lisan."}
                    </span>
                  </div>
                </div>

                {/* Pelajaran Saat Ini Player Card */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col gap-4 shadow-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pelajaran Saat Ini</span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 text-[10px] font-bold rounded">
                      Audio
                    </span>
                  </div>

                  {/* Progress Slider */}
                  <div className="flex flex-col gap-1 pt-2">
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${totalTime ? (currentTime / totalTime) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(totalTime)}</span>
                    </div>
                  </div>

                  {/* Media Controls */}
                  <div className="flex justify-center items-center gap-6 py-2">
                    {/* Rewind */}
                    <button
                      onClick={handleRewind}
                      className="p-2 text-slate-650 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-all"
                      title="Ulangi 10 Detik"
                    >
                      <RotateCcw className="w-5 h-5" />
                    </button>

                    {/* Play/Pause */}
                    <button
                      onClick={handlePlayPause}
                      className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md active:scale-95 transition-all"
                      title={isPlaying ? "Jeda Suara" : "Putar Suara"}
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
                    </button>

                    {/* Forward */}
                    <button
                      onClick={handleForward}
                      className="p-2 text-slate-650 hover:text-slate-850 dark:text-slate-400 dark:hover:text-slate-200 transition-all"
                      title="Maju 10 Detik"
                    >
                      <RotateCw className="w-5 h-5" />
                    </button>

                    {/* Mute/Volume Toggle */}
                    <button
                      onClick={handleMuteToggle}
                      className={`p-2 rounded-lg transition-all ${
                        isMuted 
                          ? "text-red-500 hover:text-red-600 bg-red-50 dark:bg-red-950/20" 
                          : "text-slate-650 hover:text-slate-850 dark:text-slate-450 dark:hover:text-slate-200"
                      }`}
                      title={isMuted ? "Aktifkan Audio" : "Bisukan Audio"}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

              </div>

              {/* Sisi Kanan: Transkrip Card (7 Columns) */}
              <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col overflow-hidden">
                {/* Header Transkrip */}
                <div className="px-5 py-4 border-b border-slate-150 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <span className="font-extrabold text-sm text-slate-800 dark:text-white">
                      Transkrip: Belajar {selectedMaterialId ? materials.find(m => m.id.toString() === selectedMaterialId)?.title : "Umum"}
                    </span>
                  </div>
                  {/* Inclusive Text Input Toggler */}
                  <button
                    onClick={() => setShowTextInput(!showTextInput)}
                    className={`px-3 py-1.5 border rounded-xl text-xs font-bold transition-all ${
                      showTextInput
                        ? "bg-blue-50 text-blue-600 border-blue-200"
                        : "border-slate-200 dark:border-slate-850 text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {showTextInput ? "Gunakan Suara Saja" : "Gunakan Teks Input"}
                  </button>
                </div>

                {/* Transkrip Chat Area */}
                <ScrollArea.Root className="flex-1 overflow-hidden bg-white dark:bg-slate-900">
                  <ScrollArea.Viewport ref={scrollRef} className="h-full w-full p-5 space-y-4">
                    {messages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center p-8 mt-12">
                        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                          Belum ada pembicaraan lisan. Silakan klik tombol **Mulai Berbicara** di sebelah kiri atau gunakan tombol prompt cepat di atas.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg, i) => {
                        const isUser = msg.role === "user";
                        const displayContent = msg.content.replace(/\[Halo, aku di tingkat: (SD|SMP|SMA|Kuliah)\]\n?/, '');

                        return (
                          <div
                            key={msg.id != null ? `msg-${msg.id}` : `msg-ui-${i}`}
                            className={`flex flex-col max-w-[85%] ${
                              isUser ? "ml-auto items-end" : "mr-auto items-start"
                            }`}
                          >
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 px-1">
                              {isUser ? "Siswa" : "StudyBuddy AI"}
                            </span>

                            <div className="flex items-start gap-2.5 w-full">
                              {!isUser && (
                                <button
                                  onClick={() => speakText(displayContent)}
                                  className="p-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-450 transition-all flex-shrink-0 mt-1 self-start"
                                  title="Bacakan Ulang Suara"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <div
                                className={`p-3.5 rounded-2xl border ${getTextSizeClass()} leading-relaxed ${
                                  isUser
                                    ? "bg-blue-600 border-blue-750 text-white shadow-xs"
                                    : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-100"
                                }`}
                              >
                                {isUser ? (
                                  <div className="whitespace-pre-wrap">{displayContent}</div>
                                ) : (
                                  <div className="prose prose-sm dark:prose-invert max-w-none markdown-content">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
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
                  </ScrollArea.Viewport>
                </ScrollArea.Root>

                {/* Inclusive Text input form at bottom if toggled */}
                {showTextInput && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2.5 bg-slate-50 dark:bg-slate-900 shadow-inner"
                  >
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Ketik pertanyaanmu di sini..."
                      className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-800 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="px-4 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-750 active:scale-95 transition-all disabled:opacity-50"
                    >
                      Kirim
                    </button>
                  </form>
                )}

              </div>

            </div>

          </div>
        )}

        {/* 3. FLASHCARDS TAB (AudioQuiz 3D Component) */}
        {activeTab === "flashcards" && (
          <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <AudioQuiz educationLevel={user?.educationLevel || "SD"} currentTopic="Pelajaran Umum" />
          </div>
        )}

        {/* 4. HISTORY TAB */}
        {activeTab === "history" && (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 max-w-3xl mx-auto w-full">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Riwayat Obrolan Belajar</h2>
            
            <div className="flex flex-col gap-2">
              {chats.length === 0 ? (
                <p className="text-center text-sm text-slate-400 mt-8">Belum ada riwayat diskusi.</p>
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
                Tambah Materi Latihan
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
                  accept=".txt" 
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-350 block">Unggah File .txt</span>
                <span className="text-[10px] text-slate-450 mt-1 block">Atau tempelkan isi dokumen PDF Anda pada kolom di bawah</span>
              </div>

              {/* Title Input */}
              <div className="space-y-1">
                <label htmlFor="mat-title" className="text-xs font-bold text-slate-500 dark:text-slate-400 block">Judul Materi:</label>
                <input 
                  id="mat-title"
                  type="text" 
                  value={newMaterialTitle}
                  onChange={(e) => setNewMaterialTitle(e.target.value)}
                  placeholder="Misal: Ringkasan Fotosintesis"
                  className="w-full border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Text Area Content */}
              <div className="space-y-1">
                <label htmlFor="mat-content" className="text-xs font-bold text-slate-500 dark:text-slate-400 block">Isi Konten Materi:</label>
                <textarea 
                  id="mat-content"
                  rows={6}
                  value={newMaterialContent}
                  onChange={(e) => setNewMaterialContent(e.target.value)}
                  placeholder="Tempelkan (paste) salinan teks dari buku, ringkasan, atau PDF Anda di sini..."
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
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMaterial || !newMaterialTitle.trim() || !newMaterialContent.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white rounded-xl font-bold text-xs transition-all shadow-sm active:scale-95"
                >
                  {isSubmittingMaterial ? "Menyimpan..." : "Simpan Materi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
