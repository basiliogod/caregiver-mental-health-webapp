export function diaLisboa(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function inicioDiaLisboa(key: string): Date {
  const target = new Date(`${key}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
    !Number.isFinite(target.getTime()) ||
    target.toISOString().slice(0, 10) !== key
  ) {
    throw new RangeError("Data inválida.");
  }
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  let instant = target.getTime();
  // Converte a meia-noite civil para UTC usando o desvio real nessa noite.
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(instant)).map((p) => [p.type, p.value]),
    );
    const wallTime = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    instant += target.getTime() - wallTime;
  }
  return new Date(instant);
}

export function fimDiaLisboa(key: string): Date {
  inicioDiaLisboa(key);
  const next = new Date(`${key}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return new Date(
    inicioDiaLisboa(next.toISOString().slice(0, 10)).getTime() - 1,
  );
}
