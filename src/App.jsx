import React, { useState, useEffect, useMemo, useRef } from "react";
import axios from "axios";
import {
  Calendar, Users, GraduationCap, Clock, ChevronRight, Sparkles, BookOpen,
  Languages, Calculator, Atom, FlaskConical, Dna, Globe, Landmark, Scroll,
  Brain, Scale, Users2, TrendingUp, Terminal, Monitor, Dumbbell, Palette,
  Music, BookHeart, UserCog, Wrench, HelpCircle
} from "lucide-react";
import { Analytics } from "@vercel/analytics/react";

// Asigură-te că ai importat CSS-ul de mai sus!
// import "./index.css"; 

const GITHUB_JSON_URL = "https://raw.githubusercontent.com/helbetmathias/brukenthal-schedule/refs/heads/main/timetable.json";
const DAYS = ["Luni", "Marti", "Miercuri", "Joi", "Vineri"];
const TIME_SLOTS_LICEU = ["07:20", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "14:50"];
const TIME_SLOTS_GIMNAZIU = ["13:00", "14:00", "14:50", "15:45", "16:35", "17:30", "18:20", "19:10"];

// --- HELPERE INSTANT ---
const getLevelFromClass = (cls) => {
  const n = parseInt(String(cls).match(/\d+/)?.[0] || "0", 10);
  return n <= 8 ? "gimnaziu" : "liceu";
};

// Calculăm ziua curentă instant, fără useEffect
const getInitialDay = (level = "liceu") => {
  const now = new Date();
  let dayIndex = now.getDay();
  const threshold = level === "gimnaziu" ? 20 : 16;
  if (now.getHours() >= threshold) dayIndex++;
  if (dayIndex >= 6 || dayIndex === 0) return "Luni";
  return DAYS[dayIndex - 1] || "Luni";
};

// CITIRE LOCALSTORAGE SINCRONĂ (Secretul vitezei)
const getInitialData = () => {
  if (typeof window === 'undefined') return null;
  try {
    const item = localStorage.getItem("scheduleData");
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
};

const getSubjectIcon = (subjectName) => {
  const text = subjectName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (text.startsWith("rom") || text.startsWith("fil")) return BookOpen;
  if (text.startsWith("eng") || text.startsWith("ger") || text.startsWith("spa") || text.startsWith("lat")) return Languages;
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
  if (text.includes("sport")) return Dumbbell;
  if (text.includes("des") || text.includes("art")) return Palette;
  if (text.includes("muz")) return Music;
  if (text.includes("rel")) return BookHeart;
  if (text.includes("dirig")) return UserCog;
  return HelpCircle;
};

export default function App() {
  // === STATE INIȚIALIZAT INSTANT ===
  // Folosim funcții în useState (() => ...) pentru a citi localStorage o singură dată, la start
  const [data, setData] = useState(() => getInitialData());
  const [loading, setLoading] = useState(() => !getInitialData()); // Dacă avem date, loading e false din start!
  
  // Citim preferințele utilizatorului instant
  const [userType, setUserType] = useState(() => localStorage.getItem("userType") || "student");
  const [savedClass] = useState(() => localStorage.getItem("selectedClass") || "");
  const [savedLevel] = useState(() => localStorage.getItem("selectedLevel") || (savedClass ? getLevelFromClass(savedClass) : ""));

  const [selectedLevel, setSelectedLevel] = useState(savedLevel);
  const [selectedClass, setSelectedClass] = useState(savedClass);
  const [isPicking, setIsPicking] = useState(!savedClass);
  
  // Ziua se calculează direct la render, nu așteaptă efecte
  const [currentDay, setCurrentDay] = useState(() => getInitialDay(savedLevel || "liceu"));

  const aliveRef = useRef(true);

  // --- BLOCARE ZOOM (Doar JS-ul necesar) ---
  useEffect(() => {
    const handleGesture = (e) => { e.preventDefault(); document.body.style.zoom = 0.99; };
    document.addEventListener("gesturestart", handleGesture);
    return () => document.removeEventListener("gesturestart", handleGesture);
  }, []);

  // --- NETWORK FETCH (Rulează în fundal) ---
  const fetchData = async () => {
    if (!aliveRef.current) return;
    try {
      // Fără ?t=... pentru a permite cache-ul browserului (304 Not Modified)
      const res = await axios.get(GITHUB_JSON_URL);
      if (!res.data?.schedule) return;

      // Actualizăm doar dacă datele sunt diferite (simplu check pe updated_at dacă există, sau overwrite)
      setData(res.data);
      localStorage.setItem("scheduleData", JSON.stringify(res.data));
      setLoading(false);
    } catch {
      // Fail silentios dacă avem cache, altfel oprim loading
      setLoading(false);
    }
  };

  useEffect(() => {
    aliveRef.current = true;
    fetchData(); // Fetch de verificare în fundal

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") fetchData();
    }, 120_000); // Polling la 2 minute

    const onVis = () => { if (document.visibilityState === "visible") fetchData(); };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      aliveRef.current = false;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // --- MEMO-uri RAPIDE ---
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
    for (const cls of allClasses) out[getLevelFromClass(cls)].push(cls);
    return out;
  }, [allClasses]);

  // --- HANDLERS ---
  const handleTypeChange = (type) => {
    setUserType(type);
    localStorage.setItem("userType", type);
  };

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
    localStorage.setItem("selectedClass", cls);
    localStorage.setItem("selectedLevel", lvl);
    setCurrentDay(getInitialDay(lvl)); // Recalculăm ziua corect
  };

  const startChange = () => {
    // Când dai schimbă, păstrăm nivelul curent selectat
    const lvl = selectedLevel || (selectedClass ? getLevelFromClass(selectedClass) : "");
    setIsPicking(true);
    setSelectedLevel(lvl);
  };

  // --- RENDER ---
  if (loading) return (
    <div className="h-full flex items-center justify-center bg-[#020617]">
      <div className="w-8 h-8 border-2 border-slate-600 border-t-white rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="flex flex-col h-full font-sans bg-[#020617] overflow-hidden text-slate-200">
      <Analytics />
      
      {/* HEADER */}
      <header className="glass-header h-14 shrink-0 flex items-center justify-between px-4 z-50 relative">
        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1.5 rounded-lg border border-white/10">
            <Calendar className="w-4 h-4 text-slate-300" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-200 tracking-wide">BRUKENTHAL</h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider opacity-80">{data?.updated_at || "LIVE"}</p>
          </div>
        </div>
        <div className="flex bg-[#1e293b]/50 p-1 rounded-lg border border-white/5">
          <button onClick={() => handleTypeChange("student")} className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition-all ${userType === "student" ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>
            <GraduationCap className="w-3 h-3" /> Elev
          </button>
          <button onClick={() => handleTypeChange("teacher")} className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition-all ${userType === "teacher" ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>
            <Users className="w-3 h-3" /> Prof
          </button>
        </div>
      </header>

      {/* CONTENT */}
      <main className="flex-1 overflow-hidden relative">
        <div key={userType} className="h-full w-full fade-enter">
          {userType === "student" ? (
            <StudentView
              classesByLevel={classesByLevel} isPicking={isPicking} selectedLevel={selectedLevel}
              selectedClass={selectedClass} onPickLevel={pickLevel} onPickClass={pickClass}
              onStartChange={startChange} scheduleData={data?.schedule} dayNotesData={data?.day_notes}
              currentDay={currentDay} onDayChange={setCurrentDay}
            />
          ) : (
            <TeacherView scheduleData={data?.schedule} classesByLevel={classesByLevel} currentDay={currentDay} onDayChange={setCurrentDay} />
          )}
        </div>
      </main>
    </div>
  );
}

// === TEACHER VIEW (Corectat pentru orele 7-9) ===
function TeacherView({ scheduleData, classesByLevel, currentDay, onDayChange }) {
  const [level, setLevel] = useState(() => localStorage.getItem("teacherLevel") || "liceu");
  
  // Efect pentru salvarea nivelului
  useEffect(() => { localStorage.setItem("teacherLevel", level); }, [level]);

  const allClasses = classesByLevel[level] || [];
  const timeSlots = level === "liceu" ? TIME_SLOTS_LICEU : TIME_SLOTS_GIMNAZIU;

  return (
    <div className="flex flex-col h-full w-full">
      {/* Selector Zile & Nivel */}
      <div className="px-4 py-2 shrink-0 space-y-2">
        <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
          {DAYS.map((day) => (
            <button key={day} onClick={() => onDayChange(day)} className={`flex-1 py-2 rounded-lg text-xs font-bold text-center transition-all ${currentDay === day ? "bg-[#1e293b] text-white shadow-sm" : "text-slate-600 hover:text-slate-400"}`}>
              {day.substring(0, 3)}
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
            <button onClick={() => setLevel("gimnaziu")} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${level === "gimnaziu" ? "bg-[#1e293b] text-white" : "text-slate-600"}`}>GIMNAZIU</button>
            <button onClick={() => setLevel("liceu")} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${level === "liceu" ? "bg-[#1e293b] text-white" : "text-slate-600"}`}>LICEU</button>
          </div>
        </div>
      </div>

      {/* Tabel Orar */}
      <div className="flex-1 overflow-auto bg-[#020617] relative pb-16 md:pb-0 ios-scroll-fix">
        <table className="w-full border-collapse min-w-[1200px]">
          <thead className="sticky top-0 z-20 bg-[#020617] shadow-sm shadow-black/50">
            <tr>
              <th className="sticky-col sticky left-0 z-30 w-14 border-b border-r border-white/5 bg-[#0f172a] text-slate-500 p-2"><Clock className="w-4 h-4 mx-auto" /></th>
              {allClasses.map((cls) => <th key={cls} className="border-b border-r border-white/5 bg-[#0f172a] text-slate-400 text-xs font-mono font-bold py-3 min-w-[80px]">{cls}</th>)}
            </tr>
          </thead>
          <tbody>
            {timeSlots.map((slotStart) => (
              <tr key={slotStart} className="hover-row group">
                {/* Coloana cu ORA */}
                <td className="sticky-col sticky left-0 z-10 border-r border-b border-white/5 bg-[#0f172a] text-slate-400 font-mono text-[11px] font-bold text-center h-20">{slotStart}</td>
                
                {/* Coloanele cu LECȚII */}
                {allClasses.map((cls) => {
                  const entries = scheduleData?.[cls]?.[currentDay] || [];
                  
                  // --- FIXUL AICI: COMPARARE NUMERICĂ ---
                  const lesson = entries.find(l => {
                    if (!l.includes("|")) return false;
                    const lessonTime = l.split("|")[0].split("-")[0].trim(); // ex: "8:00" sau "08:00"
                    
                    // Transformăm în numere ca să ignorăm zero-ul din față (8 === 08)
                    const [lH, lM] = lessonTime.split(":").map(Number);
                    const [sH, sM] = slotStart.split(":").map(Number);
                    
                    return lH === sH && lM === sM;
                  });
                  // -------------------------------------

                  const subject = lesson ? lesson.split("|")[1].trim() : "";
                  const shortSubject = subject.split("-")[0].trim();
                  const teacher = subject.includes("-") ? subject.split("-").pop().trim() : "";
                  
                  return (
                    <td key={`${cls}-${slotStart}`} className="border-r border-b border-white/5 p-1 h-20 align-middle">
                      {lesson && (
                        <div className="flex flex-col items-center justify-center">
                          <span className="font-semibold text-[10px] md:text-xs text-center leading-tight line-clamp-2 text-slate-200" title={subject}>{shortSubject}</span>
                          {teacher && <span className="text-[9px] text-slate-500 mt-0.5">{teacher}</span>}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// === STUDENT VIEW (Optimized) ===
function StudentView({ classesByLevel, isPicking, selectedLevel, selectedClass, onPickLevel, onPickClass, onStartChange, scheduleData, dayNotesData, currentDay, onDayChange }) {
  const entries = scheduleData?.[selectedClass]?.[currentDay] || [];
  const rawLessons = entries.filter((x) => String(x).includes("|"));
  const dayNotes = dayNotesData?.[selectedClass]?.[currentDay] 
    ? (Array.isArray(dayNotesData[selectedClass][currentDay]) ? dayNotesData[selectedClass][currentDay] : [dayNotesData[selectedClass][currentDay]])
    : [];

  const effectiveLevel = selectedLevel || (selectedClass ? getLevelFromClass(selectedClass) : "");

  if (isPicking || !selectedClass) {
    const levelClasses = selectedLevel ? classesByLevel[selectedLevel] || [] : [];
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center fade-enter pb-16 md:pb-0 no-bounce no-scroll-mobile">
          <div className="bg-[#1e293b]/50 p-6 rounded-full mb-6 ring-1 ring-white/5 shadow-lg shadow-black/20"><GraduationCap className="w-12 h-12 text-slate-400" /></div>
          {!selectedLevel ? (
            <>
              <h2 className="text-xl font-bold text-slate-200 mb-2">Alege nivelul</h2>
              <div className="grid grid-cols-2 gap-3 w-full max-w-xl mt-6">
                <button onClick={() => onPickLevel("gimnaziu")} className="py-4 bg-[#1e293b] hover:bg-slate-700 rounded-xl text-sm font-bold text-slate-200 border border-white/5 transition-all active:scale-95">GIMNAZIU</button>
                <button onClick={() => onPickLevel("liceu")} className="py-4 bg-[#1e293b] hover:bg-slate-700 rounded-xl text-sm font-bold text-slate-200 border border-white/5 transition-all active:scale-95">LICEU</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-200 mb-2">{selectedLevel === "gimnaziu" ? "Gimnaziu" : "Liceu"} – alege clasa</h2>
              <div className="flex gap-2 mb-6 mt-2">
                <button onClick={() => onPickLevel("gimnaziu")} className={`px-4 py-2 rounded-xl text-xs font-bold border border-white/5 transition-all ${selectedLevel === "gimnaziu" ? "bg-[#1e293b] text-white" : "bg-[#1e293b]/30 text-slate-500"}`}>GIMNAZIU</button>
                <button onClick={() => onPickLevel("liceu")} className={`px-4 py-2 rounded-xl text-xs font-bold border border-white/5 transition-all ${selectedLevel === "liceu" ? "bg-[#1e293b] text-white" : "bg-[#1e293b]/30 text-slate-500"}`}>LICEU</button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 w-full max-w-2xl">
                {levelClasses.map((cls, idx) => (
                  <button key={cls} style={{ "--delay": idx }} onClick={() => onPickClass(cls)} className="stagger-item py-3 bg-[#1e293b] hover:bg-slate-700 hover:text-white rounded-xl text-sm font-mono font-bold text-slate-400 border border-white/5 transition-all active:scale-95 duration-200">{cls}</button>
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
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 flex items-center gap-2"><Sparkles className="w-3 h-3" /> CLASA TA</p>
          <h1 className="text-3xl font-mono font-bold text-white tracking-tight">{selectedClass}</h1>
          <p className="text-[10px] text-slate-500 font-mono tracking-wider mt-1">{effectiveLevel.toUpperCase()}</p>
        </div>
        <button onClick={onStartChange} className="text-xs text-slate-400 hover:text-slate-200 font-medium bg-[#1e293b]/50 px-3 py-1.5 rounded-lg border border-white/5 transition-all hover:bg-[#1e293b] active:scale-95">Schimbă</button>
      </div>
      <div className="px-4 py-2 shrink-0">
        <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
          {DAYS.map((day) => (
            <button key={day} onClick={() => onDayChange(day)} className={`flex-1 py-2 rounded-lg text-xs font-bold text-center transition-all duration-200 ${currentDay === day ? "bg-[#1e293b] text-white shadow-sm scale-[1.02]" : "text-slate-600 bg-transparent hover:text-slate-400"}`}>{day.substring(0, 3)}</button>
          ))}
        </div>
      </div>
      {dayNotes.length > 0 && (
        <div className="px-4 pt-1">
          {dayNotes.map((n, i) => <div key={i} className="mb-2 text-xs text-slate-300 bg-white/[0.03] border border-white/5 rounded-xl px-3 py-2">{n}</div>)}
        </div>
      )}
      <div key={currentDay} className="flex-1 overflow-y-auto px-4 space-y-3 pt-2 pb-16 md:pb-4 no-bounce no-scroll-mobile">
        {rawLessons.length > 0 ? (
          rawLessons.map((lessonStr, idx) => {
            const parts = String(lessonStr).split("|");
            const time = parts[0].trim();
            const subjectFull = parts[1].trim();
            const subjectName = subjectFull.split("-")[0].trim();
            const teacher = subjectFull.includes("-") ? subjectFull.split("-").pop().trim() : "";
            const Icon = getSubjectIcon(subjectName);
            return (
              <div key={idx} style={{ "--delay": idx }} className="stagger-item flex items-stretch bg-[#1e293b]/20 border border-white/5 rounded-xl overflow-hidden transition-all hover:bg-[#1e293b]/40 hover:border-white/10 hover:shadow-md group">
                <div className="w-14 flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.02] group-hover:bg-white/[0.04]">
                  <span className="text-slate-200 font-mono font-bold text-xs">{time.split("-")[0]}</span>
                  <span className="text-slate-500 font-mono text-[10px]">{time.split("-")[1]}</span>
                </div>
                <div className="flex-1 px-3 py-3 flex items-center gap-4">
                  <div className="w-10 h-10 shrink-0 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10"><Icon className="w-5 h-5 text-slate-400 group-hover:text-slate-200 transition-colors" /></div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-slate-100 font-bold text-sm mb-0.5 truncate group-hover:text-white">{subjectName}</span>
                    {teacher && (<div className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-slate-500"></div><span className="text-slate-500 text-xs truncate">Prof. {teacher}</span></div>)}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-700 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </div>
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center opacity-30 pb-20 fade-enter"><div className="bg-[#1e293b] p-4 rounded-full mb-3"><Clock className="w-8 h-8 text-slate-500" /></div><p className="text-slate-500 text-sm">Zi liberă</p></div>
        )}
      </div>
    </div>
  );
}
