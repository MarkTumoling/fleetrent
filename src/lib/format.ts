export const TIMEZONE = "Asia/Manila";
const php = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
export const formatPHP = (v: number) => php.format(v);
export function formatDateTime(v: Date | string, withTime = true) {
  const d = typeof v === "string" ? new Date(v) : v;
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: TIMEZONE, year: "numeric", month: "short", day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(d);
}
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (c: unknown) => {
    const s = c == null ? "" : String(c);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
}
