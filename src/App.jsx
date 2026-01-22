import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { 
  // UI Generale
  Calendar, Users, GraduationCap, Clock, ChevronRight, Sparkles,
  
  // Iconițe Materii
  BookOpen, Languages, Calculator, Atom, FlaskConical, Dna, Globe, 
  Landmark, Scroll, Brain, Scale, Users2, TrendingUp, Terminal, 
  Monitor, Dumbbell, Palette, Music, BookHeart, UserCog, Wrench, HelpCircle
} from 'lucide-react';

// --- CONFIGURARE ---
const GITHUB_JSON_URL = 'https://raw.githubusercontent.com/helbetmathias/brukenthal-schedule/refs/heads/main/timetable.json'; 
const DAYS = ["Luni", "Marti", "Miercuri", "Joi", "Vineri"];
const TIME_SLOTS = ["07:20", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "14:50"];

// --- MAPARE ICONIȚE ---
const getSubjectIcon = (subjectName) => {
  const text = subjectName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); 
  if (text.startsWith('rom')) return BookOpen;
  if (text.startsWith('eng') || text.startsWith('ger') || text.startsWith('spa') || text.startsWith('lat') || text.startsWith('open')) return Languages;
  if (text.startsWith('mat')) return Calculator;
  if (text.startsWith('fiz')) return Atom;
  if (text.startsWith('chi')) return FlaskConical;
  if (text.startsWith('bio')) return Dna;
  if (text.startsWith('geo')) return Globe;
  if (text.includes('ieh')) return Scroll;
  if (text.includes('ist')) return Landmark;
  if (text.startsWith('fil')) return BookOpen;
  if (text.startsWith('log')) return Scale;
  if (text.startsWith('psi')) return Brain;
  if (text.startsWith('soc')) return Users2;
  if (text.startsWith('econ') || text.startsWith('edant')) return TrendingUp;
  if (text.includes('inflb') || text.includes('infib')) return Monitor;
  if (text.includes('info') || text.includes('tic')) return Terminal;
  if (text.includes('fiz') || text.includes('fotbal') || text.includes('dsp') || text.includes('sport')) return Dumbbell;
  if (text.includes('des') || text.includes('art')) return Palette;
  if (text.includes('muz')) return Music;
  if (text.includes('rel') || text.includes('rev')) return BookHeart;
  if (text.includes('dirig')) return UserCog;
  if (text.includes('lucr')) return Wrench;
  return HelpCircle;
};

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
   
  const [userType, setUserType] = useState('student'); 
  const [selectedClass, setSelectedClass] = useState('');
  const [currentDay, setCurrentDay] = useState('');

  // PERF: retry cleanup + guard
  const retryTimerRef = useRef(null);
  const aliveRef = useRef(true);
  const pollIntervalRef = useRef(null);

  // --- STILURI, ANIMATII & BLOCARE ZOOM ---
  useEffect(() => {
    // 1. FORȚARE META VIEWPORT
    const meta = document.querySelector('meta[name="viewport"]');
    const noZoomContent = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0';
    if (meta) { meta.content = noZoomContent; } 
    else {
      const newMeta = document.createElement('meta');
      newMeta.name = 'viewport'; newMeta.content = noZoomContent;
      document.head.appendChild(newMeta);
    }

    // 2. BLOCARE GESTURE START (Safari)
    const handleGesture = (e) => { e.preventDefault(); document.body.style.zoom = 0.99; };
    document.addEventListener('gesturestart', handleGesture);

    // 3. INJECTARE CSS
    const style = document.createElement('style');
    style.innerHTML = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap');
      html, body, #root {
        background-color: #020617; color: #e2e8f0; font-family: 'Inter', sans-serif;
        margin: 0; padding: 0; height: 100dvh; overflow: hidden;
        touch-action: pan-x pan-y; -webkit-text-size-adjust: 100%; overscroll-behavior-y: none;
      }
      *, *::before, *::after { outline: none !important; box-shadow: none !important; -webkit-tap-highlight-color: transparent !important; }
      *:focus-visible { outline: none !important; ring: 0 !important; border-color: transparent !important; }
      .font-mono { font-family: 'JetBrains Mono', monospace; }
      
      /* SCROLLBAR */
      ::-webkit-scrollbar { width: 5px; height: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; border: 1px solid #020617; }
      ::-webkit-scrollbar-thumb:hover { background: #475569; }
      ::-webkit-scrollbar-corner { background: #020617; } 
      
      @media (max-width: 768px) {
        .no-scroll-mobile::-webkit-scrollbar { display: none; }
        .no-scroll-mobile { -ms-overflow-style: none; scrollbar-width: none; }
      }

      .glass-header { background: rgba(2, 6, 23, 0.85); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(255, 255, 255, 0.05); transition: background 0.3s ease; }
      .fade-enter { animation: fadeInSmooth 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
      @keyframes fadeInSmooth { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .stagger-item { opacity: 0; animation: slideInStagger 0.35s cubic-bezier(0.215, 0.610, 0.355, 1.000) forwards; animation-delay: calc(var(--delay) * 0.06s); }
      @keyframes slideInStagger { from { opacity: 0; transform: translateX(-15px); } to { opacity: 1; transform: translateX(0); } }
      .transition-all { transition-duration: 0.25s; transition-timing-function: ease-out; }
      .hover-row:hover td { background-color: rgba(30, 41, 59, 0.6); transition: background-color 0.15s ease; }
      .hover-row:hover td.sticky-col { background-color: #0f172a; }
      .no-bounce { overscroll-behavior-y: contain; }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); document.removeEventListener('gesturestart', handleGesture); };
  }, []);

  // Fetch helper (cu retry + guard)
  const fetchData = async (retries = 2) => {
  try {
    const res = await axios.get(`${GITHUB_JSON_URL}?t=${Date.now()}`);
    if (!res.data?.schedule) throw new Error("JSON Invalid");
    if (!aliveRef.current) return;

    const incoming = res.data;

    setData((prev) => {
      const prevKey = prev?.pdf_hash || prev?.updated_at || JSON.stringify(prev?.schedule || {});
      const newKey  = incoming?.pdf_hash || incoming?.updated_at || JSON.stringify(incoming?.schedule || {});

      if (prevKey === newKey) return prev;

      console.log('📘 Orar actualizat');
      localStorage.setItem('scheduleData', JSON.stringify(incoming));
      return incoming;
    });

    setError(null);
    setLoading(false); // ✅ fetch OK -> gata loading
  } catch (err) {
    if (retries > 0) {
      retryTimerRef.current = setTimeout(() => fetchData(retries - 1), 8000);
      return;
    }

    if (!aliveRef.current) return;

    console.log("Fetch failed, using cache if available.");

    const hasCache = !!localStorage.getItem('scheduleData');

    if (!hasCache) {
      setError("Nu se poate încărca orarul. Verifică conexiunea.");
      setLoading(false); // ✅ doar dacă nu avem nimic de afișat
    } else {
      // ✅ avem cache -> NU oprim loading aici (oricum deja e false din cache)
      // și nici nu punem eroare roșie, lăsăm aplicația să meargă pe cache
      setError(null);
    }
  }
};

  // --- LOGICĂ INITIALIZARE & CACHE + POLLING ---
  useEffect(() => {
    aliveRef.current = true;

    // 1. Calcul zi curentă
    const now = new Date();
    let dayIndex = now.getDay();
    if (now.getHours() >= 16) dayIndex++;
    if (dayIndex >= 6 || dayIndex === 0) setCurrentDay("Luni");
    else setCurrentDay(DAYS[dayIndex - 1] || "Luni");

    // 2. Load Settings
    const savedType = localStorage.getItem('userType');
    const savedClass = localStorage.getItem('selectedClass');
    if (savedType) setUserType(savedType);
    if (savedClass) setSelectedClass(savedClass);

    // 3. LOAD CACHE FIRST (Pt. Offline/Instant Load)
    const cachedData = localStorage.getItem('scheduleData');
    if (cachedData) {
      try {
        setData(JSON.parse(cachedData));
        setLoading(false);
      } catch (e) {
        console.error("Cache invalid", e);
      }
    }

    // 4. FETCH FRESH DATA (imediat)
    fetchData();

    // 5. POLLING la 60 sec
    pollIntervalRef.current = setInterval(() => {
      fetchData();
    }, 60_000);

    // 6. Re-fetch când revii în tab
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchData();
    };
    document.addEventListener('visibilitychange', onVis);

    // Cleanup
    return () => {
      aliveRef.current = false;

      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const allClasses = useMemo(() => {
    if (!data?.schedule) return [];
    return Object.keys(data.schedule).sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] || 0);
      const numB = parseInt(b.match(/\d+/)?.[0] || 0);
      return numA !== numB ? numA - numB : a.localeCompare(b);
    });
  }, [data]);

  const handleTypeChange = (type) => {
    setUserType(type);
    localStorage.setItem('userType', type);
  };

  if (loading) return (
    <div className="h-full flex items-center justify-center bg-[#020617]">
      <div className="w-8 h-8 border-2 border-slate-600 border-t-white rounded-full animate-spin"></div>
    </div>
  );

  if (error) return (
    <div className="h-full flex items-center justify-center text-red-400 bg-[#020617] p-4 text-center fade-enter">
      {error}
    </div>
  );

  return (
    <div className="flex flex-col h-full font-sans bg-[#020617] overflow-hidden">
      {/* HEADER */}
      <header className="glass-header h-14 shrink-0 flex items-center justify-between px-4 z-50 relative">
        <div className="flex items-center gap-3">
          <div className="bg-white/5 p-1.5 rounded-lg border border-white/10">
            <Calendar className="w-4 h-4 text-slate-300" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-200 tracking-wide">BRUKENTHAL</h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider">
              {data?.updated_at || 'LIVE'}
            </p>
          </div>
        </div>
        
        <div className="flex bg-[#1e293b]/50 p-1 rounded-lg border border-white/5">
          <button 
            onClick={() => handleTypeChange('student')} 
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition-all duration-200 focus:outline-none focus:ring-0 ${userType === 'student' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            <GraduationCap className="w-3 h-3" /> Elev
          </button>
          <button 
            onClick={() => handleTypeChange('teacher')} 
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition-all duration-200 focus:outline-none focus:ring-0 ${userType === 'teacher' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
          >
            <Users className="w-3 h-3" /> Prof
          </button>
        </div>
      </header>

      {/* CONTENT */}
      <main className="flex-1 overflow-hidden relative">
        <div key={userType} className="h-full w-full fade-enter">
          {userType === 'student' ? (
            <StudentView 
              classes={allClasses}
              selectedClass={selectedClass}
              setSelectedClass={(c) => { setSelectedClass(c); localStorage.setItem('selectedClass', c); }}
              scheduleData={data?.schedule}
              currentDay={currentDay}
              onDayChange={setCurrentDay}
            />
          ) : (
            <TeacherView 
              scheduleData={data?.schedule}
              allClasses={allClasses}
              currentDay={currentDay}
              onDayChange={setCurrentDay}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// === VIEW PROFESOR ===
function TeacherView({ scheduleData, allClasses, currentDay, onDayChange }) {
  return (
    <div className="flex flex-col h-full w-full">
      {/* Zile Tabs */}
      <div className="px-4 py-2 shrink-0">
        <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
          {DAYS.map(day => (
            <button
              key={day}
              onClick={() => onDayChange(day)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold text-center transition-all duration-200 focus:outline-none focus:ring-0 ${
                currentDay === day 
                  ? 'bg-[#1e293b] text-white shadow-sm scale-[1.02]' 
                  : 'text-slate-600 bg-transparent hover:text-slate-400 hover:bg-white/[0.02]'
              }`}
            >
              {day.substring(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel */}
      <div className="flex-1 overflow-auto bg-[#020617] custom-scrollbar relative pb-16 md:pb-0 no-bounce">
        <table key={currentDay} className="w-full border-collapse min-w-[1200px]"> 
          <thead className="sticky top-0 z-20 bg-[#020617] shadow-sm shadow-black/50">
            <tr>
              <th className="sticky-col sticky left-0 z-30 w-14 border-b border-r border-white/5 bg-[#0f172a] text-slate-500 p-2">
                <Clock className="w-4 h-4 mx-auto" />
              </th>
              {allClasses.map(cls => (
                <th key={cls} className="border-b border-r border-white/5 bg-[#0f172a] text-slate-400 text-xs font-mono font-bold py-3 min-w-[80px]">
                  {cls}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIME_SLOTS.map((slotStart) => (
              <tr key={slotStart} className="hover-row group transition-colors">
                <td className="sticky-col sticky left-0 z-10 border-r border-b border-white/5 bg-[#0f172a] text-slate-400 font-mono text-[11px] font-bold text-center h-20 shadow-[2px_0_10px_rgba(0,0,0,0.3)]">
                  {slotStart}
                </td>
                
                {allClasses.map(cls => {
                  const lessons = scheduleData[cls]?.[currentDay] || [];
                  const lesson = lessons.find(l => {
                    const lessonTime = l.split('|')[0].split('-')[0].trim();
                    const [lH, lM] = lessonTime.split(':').map(Number);
                    const [sH, sM] = slotStart.split(':').map(Number);
                    return lH === sH && lM === sM;
                  });

                  const subject = lesson ? lesson.split('|')[1].trim() : '';
                  const shortSubject = subject.includes('-') ? subject.split('-')[0] : subject;
                  const teacher = subject.includes('-') ? subject.split('-').pop().trim() : ''; 

                  return (
                    <td key={`${cls}-${slotStart}`} className="border-r border-b border-white/5 p-1 h-20 relative align-middle transition-colors">
                      {lesson ? (
                        <div className="w-full h-full flex flex-col items-center justify-center rounded p-1">
                          <span className={`font-semibold text-[10px] md:text-xs text-center leading-tight line-clamp-2 text-slate-200`} title={subject}>
                            {shortSubject}
                          </span>
                          {teacher && (
                             <span className="text-[9px] text-slate-500 mt-0.5">{teacher}</span>
                          )}
                        </div>
                      ) : null}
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

// === VIEW ELEV ===
function StudentView({ classes, selectedClass, setSelectedClass, scheduleData, currentDay, onDayChange }) {
  const rawLessons = scheduleData?.[selectedClass]?.[currentDay] || [];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {!selectedClass ? (
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center fade-enter pb-16 md:pb-0 no-bounce no-scroll-mobile">
          <div className="bg-[#1e293b]/50 p-6 rounded-full mb-6 ring-1 ring-white/5 shadow-lg shadow-black/20">
             <GraduationCap className="w-12 h-12 text-slate-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-200 mb-2">Bine ai venit!</h2>
          <p className="text-slate-500 text-sm mb-8">Alege clasa pentru a vedea orarul</p>
          
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 w-full max-w-2xl">
            {classes.map((cls, idx) => (
              <button
                key={cls}
                style={{ '--delay': idx }}
                onClick={() => setSelectedClass(cls)}
                className="stagger-item py-3 bg-[#1e293b] hover:bg-slate-700 hover:text-white rounded-xl text-sm font-mono font-bold text-slate-400 border border-white/5 transition-all active:scale-95 duration-200 focus:outline-none focus:ring-0 hover:shadow-md hover:border-white/10"
              >
                {cls}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Header Elev */}
          <div className="shrink-0 px-4 pt-4 pb-2 flex justify-between items-end fade-enter">
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Clasa Ta
              </p>
              <h1 className="text-3xl font-mono font-bold text-white tracking-tight text-shadow-sm">{selectedClass}</h1>
            </div>
            <button 
              onClick={() => setSelectedClass('')} 
              className="text-xs text-slate-400 hover:text-slate-200 font-medium bg-[#1e293b]/50 px-3 py-1.5 rounded-lg border border-white/5 transition-all hover:bg-[#1e293b] focus:outline-none focus:ring-0 active:scale-95"
            >
              Schimbă
            </button>
          </div>

          {/* Tabs Zile */}
          <div className="px-4 py-2 shrink-0">
            <div className="flex bg-[#1e293b]/30 p-1 rounded-xl border border-white/5 gap-1 backdrop-blur-sm">
              {DAYS.map(day => (
                <button
                  key={day}
                  onClick={() => onDayChange(day)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold text-center transition-all duration-200 focus:outline-none focus:ring-0 ${
                    currentDay === day 
                      ? 'bg-[#1e293b] text-white shadow-sm scale-[1.02]' 
                      : 'text-slate-600 bg-transparent hover:text-slate-400 hover:bg-white/[0.02]'
                  }`}
                >
                  {day.substring(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Lista Ore */}
          <div key={currentDay} className="flex-1 overflow-y-auto px-4 space-y-3 pt-2 custom-scrollbar pb-16 md:pb-4 no-bounce no-scroll-mobile">
            {rawLessons.length > 0 ? (
              rawLessons.map((lessonStr, idx) => {
                const parts = lessonStr.split('|');
                const time = parts[0].trim();
                const subjectFull = parts[1].trim();
                const subjectName = subjectFull.includes('-') ? subjectFull.split('-')[0].trim() : subjectFull;
                const teacher = subjectFull.includes('-') ? subjectFull.split('-').pop().trim() : '';
                
                const Icon = getSubjectIcon(subjectName);

                return (
                  <div 
                    key={idx} 
                    style={{ '--delay': idx }}
                    className="stagger-item flex items-stretch bg-[#1e293b]/20 border border-white/5 rounded-xl overflow-hidden transition-all hover:bg-[#1e293b]/40 hover:border-white/10 hover:shadow-md group"
                  >
                    {/* Time Column */}
                    <div className="w-14 flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors">
                      <span className="text-slate-200 font-mono font-bold text-xs">{time.split('-')[0]}</span>
                      <span className="text-slate-500 font-mono text-[10px]">{time.split('-')[1]}</span>
                    </div>
                    
                    {/* Details */}
                    <div className="flex-1 px-3 py-3 flex items-center gap-4">
                      {/* ICONITA MONOCROM */}
                      <div className="w-10 h-10 shrink-0 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:border-white/20 transition-all">
                        <Icon className="w-5 h-5 text-slate-400 group-hover:text-slate-200 transition-colors duration-300" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <span className="block text-slate-100 font-bold text-sm mb-0.5 truncate group-hover:text-white transition-colors">{subjectName}</span>
                        {teacher && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 rounded-full bg-slate-500 group-hover:bg-slate-400 transition-colors"></div>
                            <span className="text-slate-500 text-xs truncate group-hover:text-slate-400 transition-colors">Prof. {teacher}</span>
                          </div>
                        )}
                      </div>
                      
                      <ChevronRight className="w-4 h-4 text-slate-700 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center opacity-30 pb-20 fade-enter">
                <div className="bg-[#1e293b] p-4 rounded-full mb-3">
                  <Clock className="w-8 h-8 text-slate-500" />
                </div>
                <p className="text-slate-500 text-sm">Zi liberă</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}