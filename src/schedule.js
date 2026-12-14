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

const getLevelFromClass = (cls) => {
  const n = parseInt(String(cls).match(/\d+/)?.[0] || "0", 10);
  return n <= 8 ? "gimnaziu" : "liceu";
};

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function schoolClock(now) {
  const values = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, Number(p.value)]));
  const date = new Date(Date.UTC(values.year, values.month - 1, values.day));
  return { date, index: (date.getUTCDay() + 6) % 7, minutes: values.hour * 60 + values.minute };
}

export function schoolWeek(level, now = new Date()) {
  const { date, index, minutes } = schoolClock(now);
  const next = index + Number(minutes >= (level === "gimnaziu" ? 20 : 16) * 60);
  date.setUTCDate(date.getUTCDate() - index + (next >= 5 ? 7 : 0));
  const dates = DAYS.map((_, offset) =>
    new Date(date.getTime() + offset * 86400000).toISOString().slice(0, 10));
  return { dates, day: DAYS[next >= 5 ? 0 : next] };
}

export function readDay(feed, cls, day, week) {
  if (feed?.calendar) {
    const cell = feed.calendar[cls]?.[week.dates[DAYS.indexOf(day)]];
    return { lessons: cell?.lessons ?? [], note: cell?.note, known: Array.isArray(cell?.lessons) };
  }
  // Old offline feeds cannot distinguish missing dates from days off.
  return { lessons: feed?.schedule?.[cls]?.[day] ?? [], note: feed?.day_notes?.[cls]?.[day], known: false };
}

export function lessonLabel(label) {
  const match = label.match(/^([^\s/;]+)-([\p{Lu}][\p{L}]{0,5})$/u);
  return match ? { subjectName: match[1], teacher: match[2] } : { subjectName: label, teacher: "" };
}

const normalizeTimeRange = (value) =>
  String(value || "")
    .replace("–", "-")
    .replace(/\s+/g, "")
    .trim();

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

const getActiveLesson = (rawLessons, currentDay, now = new Date()) => {
  const { index, minutes: nowMinutes } = schoolClock(now);
  if (DAYS[index] !== currentDay) return null;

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
    (item) => nowMinutes >= item.range.start && nowMinutes < item.range.end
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

  if (unknownLessons.length) {
    // Special activities can overlap several bell periods. Never infer gaps here.
    return [...lessonsByTime.values()].flat().concat(unknownLessons).sort((a, b) =>
      (getLessonTimeRange(a.lessonStr)?.start ?? Infinity) -
      (getLessonTimeRange(b.lessonStr)?.start ?? Infinity));
  }
  if (!usedIndexes.length) return [];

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

  return out;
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

export { DAYS, getLevelFromClass, getActiveLesson, buildTimelineItems, getUrls, getOfficialUrlsForLevel };
