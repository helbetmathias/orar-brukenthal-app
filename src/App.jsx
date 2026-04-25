import React, { useState, useEffect, useMemo, useRef } from "react";
import { Analytics } from "@vercel/analytics/react";
import axios from "axios";
import {
  Calendar,
  GraduationCap,
  Clock,
  ChevronRight,
  Sparkles,
  BookOpen,
  Languages,
  Calculator,
  Atom,
  FlaskConical,
  Dna,
  Globe,
  Landmark,
  Brain,
  Scale,
  Users2,
  TrendingUp,
  Terminal,
  Dumbbell,
  Palette,
  Music,
  BookHeart,
  UserCog,
  HelpCircle,
  AlertTriangle,
  X,
  ExternalLink,
} from "lucide-react";

const GITHUB_JSON_URL =
  "https://raw.githubusercontent.com/helbetmathias/brukenthal-schedule/refs/heads/main/timetable.json";

const DAYS = ["Luni", "Marti", "Miercuri", "Joi", "Vineri"];

const getLevelFromClass = (cls) => {
  const n = parseInt(String(cls).match(/\d+/)?.[0] || "0", 10);
  return n <= 8 ? "gimnaziu" : "liceu";
};

const getInitialDay = (level = "liceu") => {
  const now = new Date();
  let dayIndex = now.getDay();
  const threshold = level === "gimnaziu" ? 20 : 16;

  if (now.getHours() >= threshold) dayIndex++;
  if (dayIndex >= 6 || dayIndex === 0) return "Luni";

  return DAYS[dayIndex - 1] || "Luni";
};

const getInitialData = () => {
  if (typeof window === "undefined") return null;

  try {
    const item = localStorage.getItem("scheduleData");
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
};

const getLocalStorageItem = (key, fallback = "") => {
  if (typeof window === "undefined") return fallback;

  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};

const getUrls = (source) => {
  if (!source) return [];
  if (Array.isArray(source.source_pdfs)) return source.source_pdfs;
  if (source.source_pdf) return [source.source_pdf];
  return [];
};

const getOfficialUrlsForLevel = (sources, level) => {
  if (level === "gimnaziu") return getUrls(sources?.gimnaziu);
  if (level === "liceu") return getUrls(sources?.liceu);
  return [];
};

const getScheduleWarningKey = (data) => {
  const liceuHash = data?.sources?.liceu?.pdf_hash || "";
  const gimnaziuHash = data?.sources?.gimnaziu?.pdf_hash || "";
  const version = [liceuHash, gimnaziuHash].filter(Boolean).join(":");

  return `scheduleWarningSeen:${version || data?.updated_at || "unknown"}`;
};

const shouldShowScheduleWarning = (data) => {
  if (typeof window === "undefined") return false;
  if (!data?.schedule) return false;

  try {
    return localStorage.getItem(getScheduleWarningKey(data)) !== "1";
  } catch {
    return true;
  }
};

const getSubjectIcon = (subjectName) => {
  const text = String(subjectName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (text.startsWith("rom") || text.startsWith("fil")) return BookOpen;

  if (
    text.startsWith("eng") ||
    text.startsWith("ger") ||
    text.startsWith("spa") ||
    text.startsWith("lat")
  ) {
    return Languages;
  }

  if (text.startsWith("mat")) return Calculator;
  if (text.startsWith("fiz")) return Atom;
  if (text.startsWith("chi")) return FlaskConical;
  if (text.startsWith("bio")) return Dna;
  if (text.startsWith("geo")) return Globe;
  if (text.includes("ist")) return Landmark;
  if (text.startsWith("log")) return Scale;
  if (text.startsWith("psi")) return Brain;
  if (text.startsWith("soc")) return Users2;
  if (text.startsWith("econ")) return TrendingUp;
  if (text.includes("info") || text.includes("tic")) return Terminal;

  if (
    text.includes("sport") ||
    text.includes("edf") ||
    text.includes("fotbal")
  ) {
    return Dumbbell;
  }

  if (text.includes("des") || text.includes("art")) return Palette;
  if (text.includes("muz")) return Music;
  if (text.includes("rel")) return BookHeart;
  if (text.includes("dirig")) return UserCog;

  return HelpCircle;
};

export default function App() {
  const initialData = getInitialData();

  const [data, setData] = useState(() => initialData);
  const [loading, setLoading] = useState(() => !initialData);

  const [savedClass] = useState(() => getLocalStorageItem("selectedClass", ""));
  const [savedLevel] = useState(() => {
    const storedLevel = getLocalStorageItem("selectedLevel", "");
    return storedLevel || (savedClass ? getLevelFromClass(savedClass) : "");
  });

  const [selectedLevel, setSelectedLevel] = useState(savedLevel);
  const [selectedClass, setSelectedClass] = useState(savedClass);
  const [isPicking, setIsPicking] = useState(!savedClass);

  const [currentDay, setCurrentDay] = useState(() =>
    getInitialDay(savedLevel || "liceu")
  );

  const [showWarning, setShowWarning] = useState(() =>
    shouldShowScheduleWarning(initialData)
  );

  const aliveRef = useRef(true);

  useEffect(() => {
    const handleGesture = (e) => {
      e.preventDefault();
      document.body.style.zoom = 0.99;
    };

    document.addEventListener("gesturestart", handleGesture);

    return () => document.removeEventListener("gesturestart", handleGesture);
  }, []);

  const dismissWarning = () => {
    try {
      if (data?.schedule) {
        localStorage.setItem(getScheduleWarningKey(data), "1");
      }
    } catch {}

    setShowWarning(false);
  };

  const fetchData = async () => {
    if (!aliveRef.current) return;

    try {
      const res = await axios.get(GITHUB_JSON_URL);

      if (!res.data?.schedule) {
        setLoading(false);
        return;
      }

      setData(res.data);

      if (shouldShowScheduleWarning(res.data)) {
        setShowWarning(true);
      }

      localStorage.setItem("scheduleData", JSON.stringify(res.data));
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    aliveRef.current = true;

    fetchData();

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") fetchData();
    }, 120_000);

    const onVis = () => {
      if (document.visibilityState === "visible") fetchData();
    };

    document.addEventListener("visibilitychange", onVis);

    return () => {
      aliveRef.current = false;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const allClasses = useMemo(() => {
    if (!data?.schedule) return [];

    return Object.keys(data.schedule).sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] || 0, 10);
      const numB = parseInt(b.match(/\d+/)?.[0] || 0, 10);

      return numA !== numB ? numA - numB : a.localeCompare(b);
    });
  }, [data]);

  const classesByLevel = useMemo(() => {
    const out = { gimnaziu: [], liceu: [] };

    for (const cls of allClasses) {
      out[getLevelFromClass(cls)].push(cls);
    }

    return out;
  }, [allClasses]);

  const pickLevel = (lvl) => {
    setSelectedLevel(lvl);
    setSelectedClass("");
    setCurrentDay(getInitialDay(lvl));
  };

  const pickClass = (cls) => {
    const lvl = selectedLevel || getLevelFromClass(cls);

    setSelectedClass(cls);
    setSelectedLevel(lvl);
    setIsPicking(false);
    setCurrentDay(getInitialDay(lvl));

    localStorage.setItem("selectedClass", cls);
    localStorage.setItem("selectedLevel", lvl);
  };

  const startChange = () => {
    const lvl =
      selectedLevel || (selectedClass ? getLevelFromClass(selectedClass) : "");

    setIsPicking(true);
    setSelectedLevel(lvl);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#020617]">
        <div className="w-8 h-8 border-2 border-slate-600 border-t-white rounded-full animate-spin" />
        <Analytics />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full font-sans bg-[#020617] overflow-hidden text-slate-200">
      <header className="glass-header h-14 shrink-0 flex items-center justify-between px-4 z-50 relative">
        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1.5 rounded-lg border border-white/10">
            <Calendar className="w-4 h-4 text-slate-300" />
          </div>

          <div>
            <h1 className="text-sm font-bold text-slate-200 tracking-wide">
              BRUKENTHAL
            </h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider opacity-80">
              {data?.updated_at || "LIVE"}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        <div className="h-full w-full fade-enter">
          <StudentView
            classesByLevel={classesByLevel}
            isPicking={isPicking}
            selectedLevel={selectedLevel}
            selectedClass={selectedClass}
            onPickLevel={pickLevel}
            onPickClass={pickClass}
            onStartChange={startChange}
            scheduleData={data?.schedule}
            dayNotesData={data?.day_notes}
            sourcesData={data?.sources}
            currentDay={currentDay}
            onDayChange={setCurrentDay}
          />
        </div>
      </main>

      {showWarning && (
        <ScheduleWarningNotice
          updatedAt={data?.updated_at}
          sources={data?.sources}
          onClose={dismissWarning}
        />
      )}

      <Analytics />
    </div>
  );
}

function ScheduleWarningNotice({ updatedAt, sources, onClose }) {
  const sourceLinks = [
    ...getUrls(sources?.liceu).map((url, index) => ({
      label:
        index === 0 ? "Orar liceu oficial" : `Orar liceu oficial ${index + 1}`,
      url,
    })),
    ...getUrls(sources?.gimnaziu).map((url, index) => ({
      label:
        index === 0
          ? "Orar gimnaziu oficial"
          : `Orar gimnaziu oficial ${index + 1}`,
      url,
    })),
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-4 pb-4 sm:pb-0">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0f172a] shadow-2xl shadow-black/40 overflow-hidden fade-enter">
        <div className="p-4 flex gap-3">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-amber-300" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-100">
                  Atenție la posibile erori
                </h2>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                  {updatedAt
                    ? `Actualizat: ${updatedAt}`
                    : "Date extrase automat"}
                </p>
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 shrink-0 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center transition-all active:scale-95"
                aria-label="Închide"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Orarul este extras automat din PDF-urile publicate de școală.
              Uneori, din cauza formatării PDF-ului, pot apărea ore incomplete,
              texte lipite sau mici greșeli la activități speciale.
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Dacă ceva pare suspect, verifică orarul oficial publicat de
              școală.
            </p>

            {sourceLinks.length > 0 && (
              <div className="mt-4 grid gap-2">
                {sourceLinks.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 px-3 py-2.5 text-xs font-bold text-slate-200 transition-all active:scale-[0.98]"
                  >
                    <span className="truncate">{item.label}</span>
                    <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            )}

            <button
              onClick={onClose}
              className="mt-4 w-full py-2.5 rounded-xl bg-slate-100 text-slate-950 text-xs font-bold hover:bg-white transition-all active:scale-[0.98]"
            >
              Am înțeles
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OfficialScheduleButton({ urls, centered = false }) {
  if (!urls?.length) return null;

  const mainUrl = urls[0];

  if (centered) {
    return (
      <a
        href={mainUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white transition-all active:scale-[0.98]"
      >
        <span>Verifică PDF-ul oficial</span>
        <ExternalLink className="w-4 h-4 shrink-0 text-slate-500" />
      </a>
    );
  }

  return (
    <div className="pt-2 pb-2">
      <a
        href={mainUrl}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/5 px-3 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-200 transition-all active:scale-[0.98]"
      >
        <span>Nu pare corect? Verifică PDF-ul oficial</span>
        <ExternalLink className="w-4 h-4 shrink-0 text-slate-500" />
      </a>
    </div>
  );
}

function StudentView({
  classesByLevel,
  isPicking,
  selectedLevel,
  selectedClass,
  onPickLevel,
  onPickClass,
  onStartChange,
  scheduleData,
  dayNotesData,
  sourcesData,
  currentDay,
  onDayChange,
}) {
  const entries = scheduleData?.[selectedClass]?.[currentDay] || [];
  const rawLessons = entries.filter((x) => String(x).includes("|"));

  const dayNotes = dayNotesData?.[selectedClass]?.[currentDay]
    ? Array.isArray(dayNotesData[selectedClass][currentDay])
      ? dayNotesData[selectedClass][currentDay]
      : [dayNotesData[selectedClass][currentDay]]
    : [];

  const effectiveLevel =
    selectedLevel || (selectedClass ? getLevelFromClass(selectedClass) : "");

  const officialUrls = getOfficialUrlsForLevel(sourcesData, effectiveLevel);

  if (isPicking || !selectedClass) {
    const levelClasses = selectedLevel
      ? classesByLevel[selectedLevel] || []
      : [];

    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center fade-enter pb-16 md:pb-0 no-bounce no-scroll-mobile">
          <div className="bg-[#1e293b]/50 p-6 rounded-full mb-6 ring-1 ring-white/5 shadow-lg shadow-black/20">
            <GraduationCap className="w-12 h-12 text-slate-400" />
          </div>

          {!selectedLevel ? (
            <>
              <h2 className="text-xl font-bold text-slate-200 mb-2">
                Alege nivelul
              </h2>

              <div className="grid grid-cols-2 gap-3 w-full max-w-xl mt-6">
                <button
                  onClick={() => onPickLevel("gimnaziu")}
                  className="py-4 bg-[#1e293b] hover:bg-slate-700 rounded-xl text-sm font-bold text-slate-200 border border-white/5 transition-all active:scale-95"
                >
                  GIMNAZIU
                </button>

                <button
                  onClick={() => onPickLevel("liceu")}
                  className="py-4 bg-[#1e293b] hover:bg-slate-700 rounded-xl text-sm font-bold text-slate-200 border border-white/5 transition-all active:scale-95"
                >
                  LICEU
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-200 mb-2">
                {selectedLevel === "gimnaziu" ? "Gimnaziu" : "Liceu"} – alege
                clasa
              </h2>

              <div className="flex gap-2 mb-6 mt-2">
                <button
                  onClick={() => onPickLevel("gimnaziu")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border border-white/5 transition-all ${
                    selectedLevel === "gimnaziu"
                      ? "bg-[#1e293b] text-white"
                      : "bg-[#1e293b]/30 text-slate-500"
                  }`}
                >
                  GIMNAZIU
                </button>

                <button
                  onClick={() => onPickLevel("liceu")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border border-white/5 transition-all ${
                    selectedLevel === "liceu"
                      ? "bg-[#1e293b] text-white"
                      : "bg-[#1e293b]/30 text-slate-500"
                  }`}
                >
                  LICEU
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 w-full max-w-2xl">
                {levelClasses.map((cls, idx) => (
                  <button
                    key={cls}
                    style={{ "--delay": idx }}
                    onClick={() => onPickClass(cls)}
                    className="stagger-item py-3 bg-[#1e293b] hover:bg-slate-700 hover:text-white rounded-xl text-sm font-mono font-bold text-slate-400 border border-white/5 transition-all active:scale-95 duration-200"
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="shrink-0 px-4 pt-4 pb-2 flex justify-between items-end fade-enter">
        <div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 flex items-center gap-2">
            <Sparkles className="w-3 h-3" /> CLASA TA
          </p>

          <h1 className="text-3xl font-mono font-bold text-white tracking-tight">
            {selectedClass}
          </h1>

          <p className="text-[10px] text-slate-500 font-mono tracking-wider mt-1">
            {effectiveLevel.toUpperCase()}
          </p>
        </div>

        <button
          onClick={onStartChange}
          className="text-xs text-slate-400 hover:text-slate-200 font-medium bg-[#1e293b]/50 px-3 py-1.5 rounded-lg border border-white/5 transition-all hover:bg-[#1e293b] active:scale-95"
        >
          Schimbă
        </button>
      </div>

      <div className="px-4 py-2 shrink-0">
        <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
          {DAYS.map((day) => (
            <button
              key={day}
              onClick={() => onDayChange(day)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold text-center transition-all duration-200 ${
                currentDay === day
                  ? "bg-[#1e293b] text-white shadow-sm scale-[1.02]"
                  : "text-slate-600 bg-transparent hover:text-slate-400"
              }`}
            >
              {day.substring(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {dayNotes.length > 0 && (
        <div className="px-4 pt-1">
          {dayNotes.map((n, i) => (
            <div
              key={i}
              className="mb-2 text-xs text-slate-300 bg-white/[0.03] border border-white/5 rounded-xl px-3 py-2"
            >
              {n}
            </div>
          ))}
        </div>
      )}

      <div
        key={currentDay}
        className="flex-1 overflow-y-auto px-4 space-y-3 pt-2 pb-16 md:pb-4 no-bounce no-scroll-mobile"
      >
        {rawLessons.length > 0 ? (
          <>
            {rawLessons.map((lessonStr, idx) => {
              const parts = String(lessonStr).split("|");
              const time = parts[0]?.trim() || "";
              const subjectFull = parts.slice(1).join("|").trim();
              const subjectName = subjectFull.split("-")[0].trim();
              const teacher = subjectFull.includes("-")
                ? subjectFull.split("-").pop().trim()
                : "";
              const Icon = getSubjectIcon(subjectName);

              return (
                <div
                  key={`${currentDay}-${idx}-${lessonStr}`}
                  style={{ "--delay": idx }}
                  className="stagger-item flex items-stretch bg-[#1e293b]/20 border border-white/5 rounded-xl overflow-hidden transition-all hover:bg-[#1e293b]/40 hover:border-white/10 hover:shadow-md group"
                >
                  <div className="w-14 flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.02] group-hover:bg-white/[0.04]">
                    <span className="text-slate-200 font-mono font-bold text-xs">
                      {time.split("-")[0]}
                    </span>
                    <span className="text-slate-500 font-mono text-[10px]">
                      {time.split("-")[1]}
                    </span>
                  </div>

                  <div className="flex-1 px-3 py-3 flex items-center gap-4">
                    <div className="w-10 h-10 shrink-0 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10">
                      <Icon className="w-5 h-5 text-slate-400 group-hover:text-slate-200 transition-colors" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="block text-slate-100 font-bold text-sm mb-0.5 truncate group-hover:text-white">
                        {subjectName}
                      </span>

                      {teacher && (
                        <div className="flex items-center gap-1.5">
                          <div className="w-1 h-1 rounded-full bg-slate-500" />
                          <span className="text-slate-500 text-xs truncate">
                            Prof. {teacher}
                          </span>
                        </div>
                      )}
                    </div>

                    <ChevronRight className="w-4 h-4 text-slate-700 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </div>
                </div>
              );
            })}

            <OfficialScheduleButton urls={officialUrls} />
          </>
        ) : (
          <div className="min-h-[55vh] flex flex-col items-center justify-center fade-enter">
            <div className="flex flex-col items-center">
              <div className="bg-[#1e293b]/80 border border-white/5 p-4 rounded-full mb-3">
                <Clock className="w-8 h-8 text-slate-400" />
              </div>

              <p className="text-slate-400 text-sm font-medium">Zi liberă</p>
            </div>

            <OfficialScheduleButton urls={officialUrls} centered />
          </div>
        )}
      </div>
    </div>
  );
}
