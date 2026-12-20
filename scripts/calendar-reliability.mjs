import { setTimeout as sleep } from "node:timers/promises";

const MONTHS = "January February March April May June July August September October November December".split(" ");

export function singaporeDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Singapore", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now);
  const part = type => parts.find(p => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function expectedDay() {
  return process.env.CALENDAR_EXPECTED_DATE || singaporeDay();
}

export function dateKey(text = "") {
  const match = text.trim().match(/^(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/i);
  if (!match) return null;
  const month = MONTHS.findIndex(m => m.toLowerCase() === match[2].toLowerCase()) + 1;
  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

export function assertFreshDate(text, expected) {
  if (dateKey(text) !== expected) {
    throw new Error(`Missing or stale calendar date: ${text || "(missing)"}; expected ${expected} SGT`);
  }
}

export function assertCalendarData(data, expected) {
  assertFreshDate(data.date, expected);
  for (const field of ["tamil_date", "nalla_neram", "rahu_kaalam", "yamagandam", "kuligai", "sunrise", "thithi", "star"]) {
    if (typeof data[field] !== "string" || !data[field].trim() || data[field] === "Not available") {
      throw new Error(`Missing required calendar field: ${field}`);
    }
  }
}

export function checkHttp(status) {
  if (status >= 200 && status < 300) return;
  const error = new Error(`Calendar website returned HTTP ${status}`);
  error.permanent = ![408, 425, 429].includes(status) && !(status >= 500 && status <= 599);
  throw error;
}

export async function withRetry(label, operation, { delays = [5000, 10000, 20000], wait = sleep } = {}) {
  for (let attempt = 1; attempt <= delays.length + 1; attempt++) {
    try {
      return await operation(attempt);
    } catch (error) {
      console.warn(`[${label}] attempt ${attempt}/${delays.length + 1}: ${error.cause?.code || error.message}`);
      if (error.permanent || attempt > delays.length) throw error;
      console.warn(`[${label}] retrying in ${delays[attempt - 1]} ms`);
      await wait(delays[attempt - 1]);
    }
  }
}
