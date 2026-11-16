import { describe, expect, it } from "vitest";
import { diaLisboa, inicioDiaLisboa, fimDiaLisboa } from "./datas";

describe("dias civis em Europe/Lisbon", () => {
  it("inclui os registos junto à meia-noite no verão", () => {
    expect(inicioDiaLisboa("2026-07-01").toISOString()).toBe(
      "2026-06-30T23:00:00.000Z",
    );
    expect(fimDiaLisboa("2026-07-01").toISOString()).toBe(
      "2026-07-01T22:59:59.999Z",
    );
    expect(diaLisboa(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
  });
  it("respeita os dias de 23 e 25 horas na mudança de hora", () => {
    expect(
      fimDiaLisboa("2026-03-29").getTime() -
        inicioDiaLisboa("2026-03-29").getTime() +
        1,
    ).toBe(23 * 3_600_000);
    expect(
      fimDiaLisboa("2026-10-25").getTime() -
        inicioDiaLisboa("2026-10-25").getTime() +
        1,
    ).toBe(25 * 3_600_000);
  });
  it("rejeita datas de calendário inválidas", () => {
    expect(() => inicioDiaLisboa("2026-02-30")).toThrow("Data inválida");
  });
});
