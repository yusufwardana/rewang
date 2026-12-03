export const SERVICE_DAY_NAMES = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export type ServiceDay = {
  day: number;
  closed: boolean;
  start: string | null;
  end: string | null;
};

export type ServiceSchedule = {
  timezone: "Asia/Jakarta";
  days: ServiceDay[];
};

export function emptyServiceSchedule(): ServiceSchedule {
  return {
    timezone: "Asia/Jakarta",
    days: SERVICE_DAY_NAMES.map((_, index) => ({
      day: index + 1,
      closed: true,
      start: null,
      end: null,
    })),
  };
}

export function normalizeServiceSchedule(value: unknown): ServiceSchedule | null {
  if (!value || typeof value !== "object") return null;
  const schedule = value as Partial<ServiceSchedule>;
  if (schedule.timezone !== "Asia/Jakarta" || !Array.isArray(schedule.days) || schedule.days.length !== 7) return null;
  const days = schedule.days.map((day, index) => {
    if (!day || day.day !== index + 1 || typeof day.closed !== "boolean") return null;
    if (day.closed) {
      return day.start === null && day.end === null
        ? { day: index + 1, closed: true, start: null, end: null }
        : null;
    }
    if (typeof day.start !== "string" || typeof day.end !== "string"
      || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(day.start)
      || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(day.end)
      || day.start >= day.end) return null;
    return { day: index + 1, closed: false, start: day.start, end: day.end };
  });
  return days.every(Boolean)
    ? { timezone: "Asia/Jakarta", days: days as ServiceDay[] }
    : null;
}

export function serviceScheduleLines(schedule: ServiceSchedule): string[] {
  return schedule.days.map((day, index) =>
    `${SERVICE_DAY_NAMES[index]}: ${day.closed ? "Tutup" : `${day.start}–${day.end}`}`,
  );
}

export function describeServiceSchedule(value: unknown): string {
  const schedule = normalizeServiceSchedule(value);
  if (!schedule) return "Belum diatur";
  return schedule.days
    .map((day, index) => `${SERVICE_DAY_NAMES[index]} ${day.closed ? "tutup" : `${day.start}–${day.end}`}`)
    .join(", ");
}
