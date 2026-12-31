import { describe, expect, it } from "vitest";
import { formatCountdown, formatEventTime, getEventDateItems, getNextDateItem, groupEventsByMonth } from "./eventDates";

describe("hora de los eventos", () => {
  it("conserva la hora de cada fecha", () => {
    const items = getEventDateItems({ fechas: [{ id: 1, fecha: "2027-01-02", hora: "23:00:00" }] });
    expect(items[0].hora).toBe("23:00:00");
  });

  it("muestra horas y minutos, o nada si falta", () => {
    expect(formatEventTime("23:00:00")).toBe("23:00 h");
    expect(formatEventTime(null)).toBe("");
  });
});

describe("agenda", () => {
  const ahora = new Date(2026, 11, 30, 22, 0);

  it("cuenta los días por calendario, no por horas", () => {
    expect(formatCountdown("2026-12-30", ahora)).toBe("Hoy");
    expect(formatCountdown("2026-12-31", ahora)).toBe("Mañana");
    expect(formatCountdown("2027-01-16", ahora)).toBe("En 17 días");
    expect(formatCountdown("2026-12-29", ahora)).toBe("");
  });

  it("en un festival de varios días usa el que viene", () => {
    const festival = { fechas: [{ id: 1, fecha: "2026-12-29" }, { id: 2, fecha: "2026-12-31" }] };
    expect(getNextDateItem(festival, ahora).fecha).toBe("2026-12-31");
  });

  it("agrupa por mes y separa los años", () => {
    const eventos = ["2026-12-31", "2027-01-16", "2027-01-23", "2027-12-01"].map((fecha, id) => ({ id, fechas: [{ id, fecha }] }));
    const grupos = groupEventsByMonth([...eventos, { id: 9, fechas: [] }], ahora);
    expect(grupos.map((g) => [g.mes, g.anio, g.eventos.length])).toEqual([
      ["diciembre", 2026, 1], ["enero", 2027, 2], ["diciembre", 2027, 1], ["Por confirmar", null, 1],
    ]);
  });
});
