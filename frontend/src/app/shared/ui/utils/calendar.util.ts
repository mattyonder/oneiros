export interface ICalendarDayCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

let uiIdSequence = 0;

export function nextUiId(prefix: string): string {
  uiIdSequence += 1;

  return `oneiros-${prefix}-${uiIdSequence}`;
}

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const yyyy = String(year).padStart(4, "0");
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}`;
}

export function todayIsoDate(now: Date = new Date()): string {
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseIsoDate(iso: string | null | undefined): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;

  const [yearStr, monthStr, dayStr] = iso.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const day = Number(dayStr);
  const date = new Date(year, monthIndex, day);

  if (date.getFullYear() !== year || date.getMonth() !== monthIndex || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function formatLocalizedDate(iso: string | null | undefined, locale: string): string {
  const date = parseIsoDate(iso);
  if (!date) return "";

  try {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  } catch {
    return iso ?? "";
  }
}

export function parseUserDateInput(raw: string, locale: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return parseIsoDate(trimmed) ? trimmed : null;
  }

  const slashMatch = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!slashMatch) return null;

  const first = Number(slashMatch[1]);
  const second = Number(slashMatch[2]);
  const year = Number(slashMatch[3]);
  const isEnglishUs = locale.toLowerCase().startsWith("en");
  const month = isEnglishUs ? first : second;
  const day = isEnglishUs ? second : first;
  const iso = toIsoDate(year, month - 1, day);

  return parseIsoDate(iso) ? iso : null;
}

export function formatMonthYearLabel(year: number, monthIndex: number, locale: string): string {
  const date = new Date(year, monthIndex, 1);

  try {
    const formatted = new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
    }).format(date);

    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return `${monthIndex + 1}/${year}`;
  }
}

export function getWeekdayLabels(locale: string): string[] {
  const labels: string[] = [];
  const sundayAnchor = new Date(2026, 11, 20);

  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(sundayAnchor.getFullYear(), sundayAnchor.getMonth(), sundayAnchor.getDate() + offset);
    try {
      labels.push(new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date).replace(/\.$/, ""));
    } catch {
      labels.push(String(offset));
    }
  }

  return labels;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  todayIso: string = todayIsoDate()
): ICalendarDayCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstDayOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startOffset);
  const cells: ICalendarDayCell[] = [];

  for (let index = 0; index < 42; index += 1) {
    const current = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    const iso = toIsoDate(current.getFullYear(), current.getMonth(), current.getDate());
    cells.push({
      iso,
      day: current.getDate(),
      inCurrentMonth: current.getMonth() === monthIndex,
      isToday: iso === todayIso,
    });
  }

  return cells;
}
