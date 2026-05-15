import React, { useState, useEffect, useMemo, useRef } from "react";
import { Analytics } from "@vercel/analytics/react";
import axios from "axios";
import {
  Calendar,
  GraduationCap,
  Clock,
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
  Monitor,
  Dumbbell,
  Palette,
  Music,
  BookHeart,
  UserCog,
  HelpCircle,
  AlertTriangle,
  X,
  ExternalLink,
  Wrench,
  Mic2,
  Guitar,
  Scroll,
} from "lucide-react";

const GITHUB_JSON_URL =
  "https://raw.githubusercontent.com/helbetmathias/brukenthal-schedule/refs/heads/main/timetable.json";

const DAYS = ["Luni", "Marti", "Miercuri", "Joi", "Vineri"];

const LICEU_TIME_SLOTS = [
  "7:20-8:00",
  "8:00-8:50",
  "9:00-9:50",
  "10:00-10:50",
  "11:00-11:50",
  "12:00-12:50",
  "13:00-13:45",
  "14:00-14:45",
  "14:50-15:35",
];

const GIMNAZIU_TIME_SLOTS = [
  "13:00-13:45",
  "14:00-14:45",
  "14:50-15:35",
  "15:45-16:30",
  "16:35-17:20",
  "17:30-18:15",
  "18:20-19:05",
  "19:10-19:55",
];

const ICON_COLORS = {
  neutral: {
    box: "bg-white/5 border-white/10 group-hover:bg-white/10",
    icon: "text-slate-400 group-hover:text-slate-200",
  },

  literature: {
    box: "bg-amber-500/10 border-amber-400/20",
    icon: "text-amber-300",
  },

  language: {
    box: "bg-cyan-500/10 border-cyan-400/20",
    icon: "text-cyan-300",
  },

  math: {
    box: "bg-blue-500/10 border-blue-400/20",
    icon: "text-blue-300",
  },

  physics: {
    box: "bg-violet-500/10 border-violet-400/20",
    icon: "text-violet-300",
  },

  chemistry: {
    box: "bg-red-500/10 border-red-400/20",
    icon: "text-red-300",
  },

  biology: {
    box: "bg-emerald-500/10 border-emerald-400/20",
    icon: "text-emerald-300",
  },

  geography: {
    box: "bg-teal-500/10 border-teal-400/20",
    icon: "text-teal-300",
  },

  history: {
    box: "bg-rose-500/10 border-rose-400/20",
    icon: "text-rose-300",
  },

  social: {
    box: "bg-indigo-500/10 border-indigo-400/20",
    icon: "text-indigo-300",
  },

  tech: {
    box: "bg-green-500/10 border-green-400/20",
    icon: "text-green-300",
  },

  sport: {
    box: "bg-lime-500/10 border-lime-400/20",
    icon: "text-lime-300",
  },

  art: {
    box: "bg-pink-500/10 border-pink-400/20",
    icon: "text-pink-300",
  },

  music: {
    box: "bg-fuchsia-500/10 border-fuchsia-400/20",
    icon: "text-fuchsia-300",
  },

  religion: {
    box: "bg-purple-500/10 border-purple-400/20",
    icon: "text-purple-300",
  },

  economy: {
    box: "bg-yellow-500/10 border-yellow-400/20",
    icon: "text-yellow-300",
  },

  class: {
    box: "bg-slate-400/10 border-slate-300/20",
    icon: "text-slate-300",
  },

  special: {
    box: "bg-pink-500/10 border-pink-400/20",
    icon: "text-pink-300",
  },
};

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

const normalizeTimeRange = (value) =>
  String(value || "")
    .replace("–", "-")
    .replace(/\s+/g, "")
    .trim();

const getTodayName = () => {
  const dayIndex = new Date().getDay();

  if (dayIndex === 0 || dayIndex === 6) return "";

  return DAYS[dayIndex - 1] || "";
};

const parseTimeToMinutes = (value) => {
  const [hours, minutes] = String(value || "")
    .split(":")
    .map((x) => parseInt(x, 10));

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;

  return hours * 60 + minutes;
};

const parseTimeRangeToMinutes = (timeRange) => {
  const normalized = normalizeTimeRange(timeRange);
  const [start, end] = normalized.split("-");

  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);

  if (startMinutes === null || endMinutes === null) return null;

  return {
    start: startMinutes,
    end: endMinutes,
  };
};

const getLessonTimeRange = (lessonStr) => {
  const time = String(lessonStr || "").split("|")[0]?.trim() || "";
  return parseTimeRangeToMinutes(time);
};

const getActiveLesson = (rawLessons, currentDay) => {
  const todayName = getTodayName();

  if (!todayName || currentDay !== todayName) return null;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const lessons = rawLessons
    .map((lessonStr, lessonIndex) => ({
      lessonStr,
      lessonIndex,
      range: getLessonTimeRange(lessonStr),
    }))
    .filter((item) => item.range)
    .sort((a, b) => a.range.start - b.range.start);

  if (!lessons.length) return null;

  const firstLesson = lessons[0];
  const lastLesson = lessons[lessons.length - 1];

  if (nowMinutes < firstLesson.range.start || nowMinutes > lastLesson.range.end) {
    return null;
  }

  const currentLesson = lessons.find(
    (item) => nowMinutes >= item.range.start && nowMinutes <= item.range.end
  );

  if (currentLesson) {
    return {
      lessonIndex: currentLesson.lessonIndex,
      status: "now",
    };
  }

  const nextLesson = lessons.find((item) => nowMinutes < item.range.start);

  if (nextLesson) {
    return {
      lessonIndex: nextLesson.lessonIndex,
      status: "next",
    };
  }

  return null;
};

const getTimeSlotsForLevel = (level) =>
  level === "gimnaziu" ? GIMNAZIU_TIME_SLOTS : LICEU_TIME_SLOTS;

const buildTimelineItems = (rawLessons, level) => {
  const slots = getTimeSlotsForLevel(level);
  const slotIndex = new Map(slots.map((slot, index) => [slot, index]));

  const lessonsByTime = new Map();
  const unknownLessons = [];

  rawLessons.forEach((lessonStr, lessonIndex) => {
    const parts = String(lessonStr).split("|");
    const time = normalizeTimeRange(parts[0]);
    const subjectFull = parts.slice(1).join("|").trim();

    if (!time || !subjectFull) return;

    const lessonItem = {
      type: "lesson",
      lessonStr,
      lessonIndex,
    };

    if (!slotIndex.has(time)) {
      unknownLessons.push(lessonItem);
      return;
    }

    if (!lessonsByTime.has(time)) lessonsByTime.set(time, []);
    lessonsByTime.get(time).push(lessonItem);
  });

  const usedIndexes = [...lessonsByTime.keys()]
    .map((time) => slotIndex.get(time))
    .filter((index) => Number.isInteger(index))
    .sort((a, b) => a - b);

  if (!usedIndexes.length) {
    return rawLessons.map((lessonStr, lessonIndex) => ({
      type: "lesson",
      lessonStr,
      lessonIndex,
    }));
  }

  const firstIndex = usedIndexes[0];
  const lastIndex = usedIndexes[usedIndexes.length - 1];

  const out = [];

  for (let i = firstIndex; i <= lastIndex; i++) {
    const slot = slots[i];
    const lessons = lessonsByTime.get(slot) || [];

    if (lessons.length) {
      for (const lesson of lessons) {
        out.push(lesson);
      }
    } else {
      out.push({
        type: "free",
        time: slot,
      });
    }
  }

  return [...out, ...unknownLessons];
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

const normalizeSubjectText = (subjectName) =>
  String(subjectName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .trim();

const getSubjectVisual = (subjectName, coloredIcons) => {
  const text = normalizeSubjectText(subjectName);

  let Icon = HelpCircle;
  let colorKey = "neutral";

  if (text.startsWith("rom") || text.startsWith("fil")) {
    Icon = BookOpen;
    colorKey = "literature";
  } else if (text.startsWith("log")) {
    Icon = Scale;
    colorKey = "social";
  } else if (text.startsWith("psi")) {
    Icon = Brain;
    colorKey = "social";
  } else if (text.startsWith("soc") || text.startsWith("eds")) {
    Icon = Users2;
    colorKey = "social";
  } else if (
    text.startsWith("eng") ||
    text.startsWith("open") ||
    text.startsWith("ger") ||
    text.startsWith("spa") ||
    text.startsWith("lat") ||
    text.startsWith("ell")
  ) {
    Icon = Languages;
    colorKey = "language";
  } else if (text.startsWith("mat")) {
    Icon = Calculator;
    colorKey = "math";
  } else if (text.startsWith("fiz")) {
    Icon = Atom;
    colorKey = "physics";
  } else if (text.startsWith("chi")) {
    Icon = FlaskConical;
    colorKey = "chemistry";
  } else if (text.startsWith("bio") || text.startsWith("lu")) {
    Icon = Dna;
    colorKey = "biology";
  } else if (text.startsWith("st") || text.startsWith("stii")) {
    Icon = FlaskConical;
    colorKey = "chemistry";
  } else if (text.startsWith("geo")) {
    Icon = Globe;
    colorKey = "geography";
  } else if (text.startsWith("ieh")) {
    Icon = Scroll;
    colorKey = "history";
  } else if (
    text.includes("ist") ||
    text.startsWith("istm") ||
    text.startsWith("istcom")
  ) {
    Icon = Landmark;
    colorKey = "history";
  } else if (
    text.includes("info") ||
    text.startsWith("inf") ||
    text.startsWith("inflb") ||
    text.startsWith("infib") ||
    text.startsWith("java")
  ) {
    Icon = Terminal;
    colorKey = "tech";
  } else if (text.startsWith("tic")) {
    Icon = Monitor;
    colorKey = "tech";
  } else if (
    text.includes("sport") ||
    text.startsWith("edf") ||
    text.startsWith("ef") ||
    text.startsWith("fb") ||
    text.includes("fotbal") ||
    text.startsWith("dsp")
  ) {
    Icon = Dumbbell;
    colorKey = "sport";
  } else if (
    text.startsWith("des") ||
    text.includes("art") ||
    text.startsWith("edart")
  ) {
    Icon = Palette;
    colorKey = "art";
  } else if (text.startsWith("muz")) {
    Icon = Music;
    colorKey = "music";
  } else if (text.startsWith("cor")) {
    Icon = Mic2;
    colorKey = "music";
  } else if (text.startsWith("chit")) {
    Icon = Guitar;
    colorKey = "music";
  } else if (
    text.startsWith("rel") ||
    text.startsWith("relor") ||
    text.startsWith("relort") ||
    text.startsWith("relev") ||
    text.startsWith("rev")
  ) {
    Icon = BookHeart;
    colorKey = "religion";
  } else if (text.startsWith("econ") || text.startsWith("edant")) {
    Icon = TrendingUp;
    colorKey = "economy";
  } else if (text.startsWith("dirig")) {
    Icon = UserCog;
    colorKey = "class";
  } else if (text.startsWith("edt")) {
    Icon = Wrench;
    colorKey = "tech";
  } else if (text === "d" || text.startsWith("d")) {
    Icon = BookOpen;
    colorKey = "literature";
  } else if (text.startsWith("eg")) {
    Icon = BookOpen;
    colorKey = "literature";
  } else if (text.startsWith("cmgu")) {
    Icon = Music;
    colorKey = "music";
  } else if (text.startsWith("aj") || text.startsWith("daj")) {
    Icon = Sparkles;
    colorKey = "special";
  } else if (text.startsWith("pdl") || text.startsWith("mg")) {
    Icon = BookOpen;
    colorKey = "literature";
  }

  const palette = coloredIcons ? ICON_COLORS[colorKey] : ICON_COLORS.neutral;

  return {
    Icon,
    boxClass: palette.box,
    iconClass: palette.icon,
  };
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

  const [coloredIcons, setColoredIcons] = useState(
    () => getLocalStorageItem("coloredIcons", "0") === "1"
  );
  const [iconToast, setIconToast] = useState("");

  const aliveRef = useRef(true);
  const toastTimeoutRef = useRef(null);

  useEffect(() => {
    const handleGesture = (e) => {
      e.preventDefault();
      document.body.style.zoom = 0.99;
    };

    document.addEventListener("gesturestart", handleGesture);

    return () => document.removeEventListener("gesturestart", handleGesture);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const showIconModeToast = (message) => {
    setIconToast(message);

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);

    toastTimeoutRef.current = setTimeout(() => {
      setIconToast("");
    }, 1600);
  };

  const toggleColoredIcons = () => {
    setColoredIcons((prev) => {
      const next = !prev;

      try {
        localStorage.setItem("coloredIcons", next ? "1" : "0");
      } catch {}

      showIconModeToast(
        next ? "Culori materii activate" : "Culori materii dezactivate"
      );

      return next;
    });
  };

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
    if (typeof document !== "undefined") {
      document.activeElement?.blur?.();
    }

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
    <div
      className="flex flex-col h-full font-sans bg-[#020617] overflow-hidden text-slate-200 select-none"
      style={{
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <header className="glass-header h-14 md:h-20 shrink-0 flex items-center justify-between px-4 md:px-8 lg:px-10 z-50 relative">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="bg-white/5 p-1.5 md:p-2.5 rounded-lg md:rounded-xl border border-white/10">
            <Calendar className="w-4 h-4 md:w-6 md:h-6 text-slate-300" />
          </div>

          <div>
            <h1 className="text-sm md:text-xl font-bold text-slate-200 tracking-wide">
              BRUKENTHAL
            </h1>
            <p className="text-[10px] md:text-sm text-slate-500 font-mono tracking-wider opacity-80">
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
            coloredIcons={coloredIcons}
            onToggleColoredIcons={toggleColoredIcons}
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

      {iconToast && <IconModeToast message={iconToast} />}

      <Analytics />
    </div>
  );
}

function IconModeToast({ message }) {
  return (
    <div className="fixed left-0 right-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-[120] flex justify-center px-4 pointer-events-none fade-enter">
      <div className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111827]/95 border border-white/10 px-4 md:px-5 py-2 md:py-3 text-xs md:text-sm font-bold text-slate-200 shadow-2xl shadow-black/40 backdrop-blur-md max-w-[calc(100vw-2rem)]">
        <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-slate-400 shrink-0" />
        <span className="truncate">{message}</span>
      </div>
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
      <div className="w-full max-w-md md:max-w-xl rounded-2xl md:rounded-3xl border border-white/10 bg-[#0f172a] shadow-2xl shadow-black/40 overflow-hidden fade-enter">
        <div className="p-4 md:p-6 flex gap-3 md:gap-4">
          <div className="w-10 h-10 md:w-14 md:h-14 shrink-0 rounded-xl md:rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 md:w-7 md:h-7 text-amber-300" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm md:text-lg font-bold text-slate-100">
                  Atenție la posibile erori
                </h2>
                <p className="text-[10px] md:text-xs text-slate-500 font-mono mt-0.5">
                  {updatedAt
                    ? `Actualizat: ${updatedAt}`
                    : "Date extrase automat"}
                </p>
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 md:w-10 md:h-10 shrink-0 rounded-lg md:rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center transition-all active:scale-95"
                aria-label="Închide"
              >
                <X className="w-4 h-4 md:w-5 md:h-5 text-slate-400" />
              </button>
            </div>

            <p className="mt-3 text-xs md:text-sm leading-relaxed text-slate-300">
              Orarul este extras automat din PDF-urile publicate de școală.
              Uneori, din cauza formatării PDF-ului, pot apărea ore incomplete,
              texte lipite sau mici greșeli la activități speciale.
            </p>

            <p className="mt-2 text-xs md:text-sm leading-relaxed text-slate-400">
              Dacă ceva pare suspect, verifică orarul oficial publicat de
              școală.
            </p>

            {sourceLinks.length > 0 && (
              <div className="mt-4 grid gap-2 md:gap-3">
                {sourceLinks.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl md:rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 px-3 md:px-4 py-2.5 md:py-3 text-xs md:text-sm font-bold text-slate-200 transition-all active:scale-[0.98]"
                  >
                    <span className="truncate">{item.label}</span>
                    <ExternalLink className="w-4 h-4 md:w-5 md:h-5 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            )}

            <button
              onClick={onClose}
              className="mt-4 w-full py-2.5 md:py-3 rounded-xl md:rounded-2xl bg-slate-100 text-slate-950 text-xs md:text-sm font-bold hover:bg-white transition-all active:scale-[0.98]"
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
        className="mt-5 inline-flex items-center gap-2 rounded-xl md:rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 px-4 md:px-6 py-2.5 md:py-3.5 text-xs md:text-sm font-bold text-slate-300 hover:text-white transition-all active:scale-[0.98]"
      >
        <span>Verifică PDF-ul oficial</span>
        <ExternalLink className="w-4 h-4 md:w-5 md:h-5 shrink-0 text-slate-500" />
      </a>
    );
  }

  return (
    <div className="pt-2 pb-2">
      <a
        href={mainUrl}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between gap-3 rounded-xl md:rounded-2xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/5 px-3 md:px-5 py-2.5 md:py-4 text-xs md:text-base font-bold text-slate-400 hover:text-slate-200 transition-all active:scale-[0.98]"
      >
        <span>Nu pare corect? Verifică PDF-ul oficial</span>
        <ExternalLink className="w-4 h-4 md:w-6 md:h-6 shrink-0 text-slate-500" />
      </a>
    </div>
  );
}

function FreeHourCard({ time, idx }) {
  return (
    <div
      style={{ "--delay": idx }}
      className="stagger-item flex items-stretch bg-white/[0.025] border border-dashed border-white/10 rounded-xl md:rounded-2xl overflow-hidden min-h-[64px] md:min-h-[88px] lg:min-h-[96px]"
    >
      <div className="w-14 md:w-24 lg:w-28 flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.015]">
        <span className="text-slate-400 font-mono font-bold text-xs md:text-base lg:text-lg">
          {time.split("-")[0]}
        </span>
        <span className="text-slate-600 font-mono text-[10px] md:text-xs lg:text-sm">
          {time.split("-")[1]}
        </span>
      </div>

      <div className="flex-1 px-3 md:px-6 py-3 md:py-5 flex items-center gap-4 md:gap-6">
        <div className="w-10 h-10 md:w-14 md:h-14 lg:w-16 lg:h-16 shrink-0 rounded-lg md:rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
          <Clock className="w-5 h-5 md:w-7 md:h-7 lg:w-8 lg:h-8 text-slate-500" />
        </div>

        <div className="flex-1 min-w-0">
          <span className="block text-slate-400 font-bold text-sm md:text-xl lg:text-2xl mb-0.5">
            Oră liberă
          </span>
          <span className="text-slate-600 text-xs md:text-sm lg:text-base">
            Fereastră în program
          </span>
        </div>
      </div>
    </div>
  );
}

function LessonCard({
  lessonStr,
  idx,
  status,
  coloredIcons,
  onToggleColoredIcons,
}) {
  const parts = String(lessonStr).split("|");
  const time = parts[0]?.trim() || "";
  const subjectFull = parts.slice(1).join("|").trim();
  const subjectName = subjectFull.split("-")[0].trim();
  const teacher = subjectFull.includes("-")
    ? subjectFull.split("-").pop().trim()
    : "";

  const { Icon, boxClass, iconClass } = getSubjectVisual(
    subjectName,
    coloredIcons
  );

  return (
    <div
      style={{ "--delay": idx }}
      className={`stagger-item flex items-stretch rounded-xl md:rounded-2xl overflow-hidden min-h-[64px] md:min-h-[88px] lg:min-h-[96px] ${
        status === "now"
          ? "bg-[#1e293b]/35 border border-cyan-300/25"
          : status === "next"
            ? "bg-[#1e293b]/25 border border-slate-300/15"
            : "bg-[#1e293b]/20 border border-white/5"
      }`}
    >
      <div className="w-14 md:w-24 lg:w-28 flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.02]">
        <span className="text-slate-200 font-mono font-bold text-xs md:text-base lg:text-lg">
          {time.split("-")[0]}
        </span>
        <span className="text-slate-500 font-mono text-[10px] md:text-xs lg:text-sm">
          {time.split("-")[1]}
        </span>
      </div>

      <div className="flex-1 px-3 md:px-6 py-3 md:py-5 flex items-center gap-4 md:gap-6">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleColoredIcons();
          }}
          className={`w-10 h-10 md:w-14 md:h-14 lg:w-16 lg:h-16 shrink-0 rounded-lg md:rounded-xl border flex items-center justify-center transition-transform duration-150 active:scale-95 touch-manipulation ${boxClass}`}
          aria-label="Activează sau dezactivează culorile materiilor"
          title="Activează/dezactivează culorile materiilor"
        >
          <Icon className={`w-5 h-5 md:w-7 md:h-7 lg:w-8 lg:h-8 transition-colors ${iconClass}`} />
        </button>

        <div className="flex-1 min-w-0 flex items-center justify-between gap-3 md:gap-4">
          <div className="min-w-0">
            <span className="block text-slate-100 font-bold text-sm md:text-xl lg:text-2xl mb-0.5 truncate">
              {subjectName}
            </span>

            {teacher && (
              <div className="flex items-center gap-1.5 md:gap-2">
                <div className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-slate-500" />
                <span className="text-slate-500 text-xs md:text-sm lg:text-base truncate">
                  Prof. {teacher}
                </span>
              </div>
            )}
          </div>

          {status && (
            <div className="shrink-0 self-center">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 md:px-3 py-1 text-[10px] md:text-xs font-bold ${
                  status === "now"
                    ? "border-cyan-300/25 bg-cyan-400/10 text-cyan-200"
                    : "border-slate-300/15 bg-white/[0.04] text-slate-300"
                }`}
              >
                {status === "now" ? "Acum" : "Urmează"}
              </span>
            </div>
          )}
        </div>
      </div>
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
  coloredIcons,
  onToggleColoredIcons,
}) {
  const entries = scheduleData?.[selectedClass]?.[currentDay] || [];
  const rawLessons = entries.filter((x) => String(x).includes("|"));

  const effectiveLevel =
    selectedLevel || (selectedClass ? getLevelFromClass(selectedClass) : "");

  const timelineItems = buildTimelineItems(rawLessons, effectiveLevel);
  const activeLesson = getActiveLesson(rawLessons, currentDay);

  const dayNotes = dayNotesData?.[selectedClass]?.[currentDay]
    ? Array.isArray(dayNotesData[selectedClass][currentDay])
      ? dayNotesData[selectedClass][currentDay]
      : [dayNotesData[selectedClass][currentDay]]
    : [];

  const officialUrls = getOfficialUrlsForLevel(sourcesData, effectiveLevel);

  if (isPicking || !selectedClass) {
    const levelClasses = selectedLevel
      ? classesByLevel[selectedLevel] || []
      : [];

    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 md:p-10 lg:p-12 flex flex-col items-center justify-center fade-enter pb-16 md:pb-10 no-bounce no-scroll-mobile">
          <div className="bg-[#1e293b]/50 p-6 md:p-8 rounded-full mb-6 md:mb-8 ring-1 ring-white/5 shadow-lg shadow-black/20">
            <GraduationCap className="w-12 h-12 md:w-16 md:h-16 text-slate-400" />
          </div>

          {!selectedLevel ? (
            <>
              <h2 className="text-xl md:text-3xl lg:text-4xl font-bold text-slate-200 mb-2">
                Alege nivelul
              </h2>

              <div className="grid grid-cols-2 gap-3 md:gap-5 w-full max-w-xl md:max-w-3xl mt-6 md:mt-8">
                <button
                  onClick={() => onPickLevel("gimnaziu")}
                  className="py-4 md:py-7 bg-[#1e293b] hover:bg-slate-700 rounded-xl md:rounded-2xl text-sm md:text-xl font-bold text-slate-200 border border-white/5 transition-all active:scale-95"
                >
                  GIMNAZIU
                </button>

                <button
                  onClick={() => onPickLevel("liceu")}
                  className="py-4 md:py-7 bg-[#1e293b] hover:bg-slate-700 rounded-xl md:rounded-2xl text-sm md:text-xl font-bold text-slate-200 border border-white/5 transition-all active:scale-95"
                >
                  LICEU
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl md:text-3xl lg:text-4xl font-bold text-slate-200 mb-2 text-center">
                {selectedLevel === "gimnaziu" ? "Gimnaziu" : "Liceu"} – alege
                clasa
              </h2>

              <div className="flex gap-2 md:gap-3 mb-6 md:mb-10 mt-2 md:mt-4">
                <button
                  onClick={() => onPickLevel("gimnaziu")}
                  className={`px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-base font-bold border border-white/5 transition-all ${
                    selectedLevel === "gimnaziu"
                      ? "bg-[#1e293b] text-white"
                      : "bg-[#1e293b]/30 text-slate-500"
                  }`}
                >
                  GIMNAZIU
                </button>

                <button
                  onClick={() => onPickLevel("liceu")}
                  className={`px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-base font-bold border border-white/5 transition-all ${
                    selectedLevel === "liceu"
                      ? "bg-[#1e293b] text-white"
                      : "bg-[#1e293b]/30 text-slate-500"
                  }`}
                >
                  LICEU
                </button>
              </div>

              <div className="grid grid-cols-4 gap-3 md:gap-6 w-full max-w-4xl px-0 md:px-8 lg:px-0">
                {levelClasses.map((cls, idx) => (
                  <button
                    key={cls}
                    style={{ "--delay": idx }}
                    onClick={() => onPickClass(cls)}
                    className="stagger-item py-3 md:py-0 md:h-20 lg:h-24 bg-[#1e293b] md:hover:bg-slate-700 md:hover:text-white rounded-xl md:rounded-2xl text-sm md:text-xl lg:text-2xl font-mono font-bold text-slate-400 border border-white/5 transition-colors active:scale-95 duration-200 outline-none focus:outline-none focus-visible:outline-none"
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
    <div className="flex flex-col h-full overflow-hidden w-full">
      <div className="shrink-0 px-4 md:px-8 lg:px-10 pt-4 md:pt-6 pb-2 md:pb-4 flex justify-between items-end fade-enter">
        <div>
          <p className="text-[10px] md:text-xs lg:text-sm text-slate-500 font-bold uppercase tracking-wider mb-1 md:mb-2 flex items-center gap-2">
            <Sparkles className="w-3 h-3 md:w-4 md:h-4" /> CLASA TA
          </p>

          <h1 className="text-3xl md:text-5xl lg:text-6xl font-mono font-bold text-white tracking-tight">
            {selectedClass}
          </h1>

          <p className="text-[10px] md:text-xs lg:text-sm text-slate-500 font-mono tracking-wider mt-1 md:mt-2">
            {effectiveLevel.toUpperCase()}
          </p>
        </div>

        <button
          onClick={onStartChange}
          className="text-xs md:text-sm lg:text-base text-slate-400 hover:text-slate-200 font-medium bg-[#1e293b]/50 px-3 md:px-5 py-1.5 md:py-3 rounded-lg md:rounded-xl border border-white/5 transition-all hover:bg-[#1e293b] active:scale-95"
        >
          Schimbă
        </button>
      </div>

      <div className="px-4 md:px-8 lg:px-10 py-2 md:py-4 shrink-0">
        <div className="flex bg-[#1e293b]/30 p-1 md:p-1.5 rounded-xl md:rounded-2xl border border-white/5 gap-1 md:gap-1.5 backdrop-blur-sm">
          {DAYS.map((day) => (
            <button
              key={day}
              onClick={() => onDayChange(day)}
              className={`flex-1 py-2 md:py-3 lg:py-4 rounded-lg md:rounded-xl text-xs md:text-sm lg:text-base font-bold text-center transition-colors duration-200 outline-none focus:outline-none focus-visible:outline-none ${
                currentDay === day
                  ? "bg-[#1e293b] text-white shadow-sm"
                  : "text-slate-600 bg-transparent md:hover:text-slate-400"
              }`}
            >
              <span className="md:hidden">{day.substring(0, 3)}</span>
              <span className="hidden md:inline">{day}</span>
            </button>
          ))}
        </div>
      </div>

      {dayNotes.length > 0 && (
        <div className="px-4 md:px-8 lg:px-10 pt-1">
          {dayNotes.map((n, i) => (
            <div
              key={i}
              className="mb-2 md:mb-3 text-xs md:text-base text-slate-300 bg-white/[0.03] border border-white/5 rounded-xl md:rounded-2xl px-3 md:px-5 py-2 md:py-3"
            >
              {n}
            </div>
          ))}
        </div>
      )}

      <div
        key={currentDay}
        className="flex-1 overflow-y-auto px-4 md:px-8 lg:px-10 space-y-3 md:space-y-4 pt-2 pb-16 md:pb-6 no-bounce no-scroll-mobile"
      >
        {rawLessons.length > 0 ? (
          <>
            {timelineItems.map((item, idx) => {
              if (item.type === "free") {
                return (
                  <FreeHourCard
                    key={`free-${currentDay}-${item.time}`}
                    time={item.time}
                    idx={idx}
                  />
                );
              }

              return (
                <LessonCard
                  key={`${currentDay}-${idx}-${item.lessonStr}`}
                  lessonStr={item.lessonStr}
                  idx={idx}
                  status={
                    activeLesson?.lessonIndex === item.lessonIndex
                      ? activeLesson.status
                      : null
                  }
                  coloredIcons={coloredIcons}
                  onToggleColoredIcons={onToggleColoredIcons}
                />
              );
            })}

            <OfficialScheduleButton urls={officialUrls} />
          </>
        ) : (
          <div className="min-h-[55vh] flex flex-col items-center justify-center fade-enter">
            <div className="flex flex-col items-center">
              <div className="bg-[#1e293b]/80 border border-white/5 p-4 md:p-6 rounded-full mb-3 md:mb-5">
                <Clock className="w-8 h-8 md:w-12 md:h-12 text-slate-400" />
              </div>

              <p className="text-slate-400 text-sm md:text-xl font-medium">
                Zi liberă
              </p>
            </div>

            <OfficialScheduleButton urls={officialUrls} centered />
          </div>
        )}
      </div>
    </div>
  );
}
