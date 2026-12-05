export const MERIDIEM_OPTIONS = ["AM", "PM"];

export const getIstParts = (value) => {
  const base = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(base.getTime()) ? new Date() : base;

  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(safeDate);

  const pick = (type) => parts.find((part) => part.type === type)?.value || "";
  const rawMeridiem = (pick("dayPeriod") || "").toUpperCase();

  return {
    date: `${pick("year")}-${pick("month")}-${pick("day")}`,
    hour: String(parseInt(pick("hour"), 10) || 12),
    minute: pick("minute"),
    meridiem: rawMeridiem.startsWith("P") ? "PM" : "AM",
  };
};

export const buildIstISOString = ({ date, hour, minute, meridiem }) => {
  if (!date || !hour || !minute) return "";

  let hours = parseInt(hour, 10) % 12;
  if (meridiem === "PM") hours += 12;

  const iso = `${date}T${String(hours).padStart(2, "0")}:${minute}:00+05:30`;
  const parsed = new Date(iso);

  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
};

export const formatSchedulePreview = ({ date, hour, minute, meridiem }) => {
  const iso = buildIstISOString({ date, hour, minute, meridiem });
  if (!iso) return "";
  const day = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
  return `${day} · ${hour}:${minute} ${meridiem} IST`;
};

/* "Today" | "Tomorrow" | "Yesterday" | "Mon, 3 Nov" (IST ke hisaab se) */
export const getIstDayLabel = (value) => {
  const target = getIstParts(value);
  if (!target.date) return "";

  const today = getIstParts(new Date());

  const toUtc = (dateStr) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };

  const diffDays = Math.round(
    (toUtc(target.date) - toUtc(today.date)) / (24 * 60 * 60 * 1000),
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(value));
};

/* "10:30 AM IST" (IST ke hisaab se) */
export const formatIstTime = (value) => {
  const { hour, minute, meridiem } = getIstParts(value);
  if (!hour) return "";
  return `${hour}:${minute} ${meridiem}`;
};
