const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function getNowIst(): Date {
  return new Date(Date.now() + IST_OFFSET_MS);
}

export function getTodayIstDateString(): string {
  const ist = getNowIst();
  return ist.toISOString().slice(0, 10);
}

export function toIstDateString(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export function parseDateOnlyUtc(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function getIstDayBoundsUtc(dateStr: string): { startUtc: Date; endUtc: Date } {
  // 00:00:00 IST is 18:30:00 UTC of the previous day
  const startUtc = new Date(new Date(`${dateStr}T00:00:00.000Z`).getTime() - IST_OFFSET_MS);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000 - 1);
  return { startUtc, endUtc };
}

export function getWeekdayFromDateString(dateStr: string): number {
  // 0 = Sunday ... 6 = Saturday (matches JS getDay())
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isWeekendDateString(dateStr: string): boolean {
  const day = getWeekdayFromDateString(dateStr);
  return day === 0 || day === 6;
}

export function isPastSlotCutoffToday(endTime: string, cutoffMinutes: number): boolean {
  const ist = getNowIst();
  const [hh, mm] = endTime.split(":").map(Number);
  const slotEndMinutes = hh * 60 + mm;
  const nowMinutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return nowMinutes >= slotEndMinutes - cutoffMinutes;
}

export function formatIstDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
