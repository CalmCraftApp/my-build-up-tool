const DAY_NAMES = ["日", "月", "火", "水", "木", "金", "土"];

export function getTodayJST(): string {
  const now = new Date();
  const jst = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tokyo" }));
  const y = jst.getFullYear();
  const m = String(jst.getMonth() + 1).padStart(2, "0");
  const d = String(jst.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateJST(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const dow = DAY_NAMES[date.getDay()];
  return `${y}年${m}月${d}日(${dow})`;
}

export function addDaysJST(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, "0");
  const nd = String(date.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

export function getDaysUntilJST(targetDateStr: string): number {
  const [ty, tm, td] = targetDateStr.split("-").map(Number);
  const [cy, cm, cd] = getTodayJST().split("-").map(Number);
  const targetUTC = Date.UTC(ty, tm - 1, td);
  const currentUTC = Date.UTC(cy, cm - 1, cd);
  return Math.round((targetUTC - currentUTC) / 86400000);
}

export function getMonthsUntilJST(targetYearMonthStr: string): number {
  const [ty, tm] = targetYearMonthStr.split("-").map(Number);
  const [cy, cm] = getTodayJST().split("-").map(Number);
  return (ty * 12 + tm) - (cy * 12 + cm);
}

export function getYearsMonthsUntilJST(
  targetYearMonthStr: string
): { years: number; months: number } {
  const [ty, tm] = targetYearMonthStr.split("-").map(Number);
  const [cy, cm] = getTodayJST().split("-").map(Number);
  const totalMonths = (ty * 12 + tm) - (cy * 12 + cm) + 1;
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
  };
}

export function getMonthsDaysUntilJST(
  targetDateStr: string
): { months: number; days: number } {
  const [ty, tm, td] = targetDateStr.split("-").map(Number);
  const [cy, cm, cd] = getTodayJST().split("-").map(Number);
  let months = (ty * 12 + tm) - (cy * 12 + cm);
  if (td < cd) months -= 1;
  const base = new Date(cy, cm - 1, cd);
  base.setMonth(base.getMonth() + months);
  const baseUTC = Date.UTC(base.getFullYear(), base.getMonth(), base.getDate());
  const targetUTC = Date.UTC(ty, tm - 1, td);
  const days = Math.round((targetUTC - baseUTC) / 86400000);
  return { months, days };
}
