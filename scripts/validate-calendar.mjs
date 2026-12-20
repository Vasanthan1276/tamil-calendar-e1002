import fs from "node:fs/promises";
import { assertCalendarData, expectedDay, singaporeDay } from "./calendar-reliability.mjs";

const data = JSON.parse(await fs.readFile("data/calendar.json", "utf8"));
const expected = expectedDay();
assertCalendarData(data, expected);
if (expected !== singaporeDay()) throw new Error("Calendar day changed during run; refusing publication");
const updated = Date.parse(data.updated_at);
const age = Date.now() - updated;
if (!Number.isFinite(age) || age < 0 || age > 15 * 60_000 || singaporeDay(new Date(updated)) !== expected) {
  throw new Error("Calendar data was not freshly generated for this run");
}
console.log(`Validated calendar date ${expected}`);
