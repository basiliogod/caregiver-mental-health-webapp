import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function ficheiros(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (nome === "generated") return [];
    return statSync(caminho).isDirectory() ? ficheiros(caminho) : /\.(tsx?|css)$/.test(nome) ? [caminho] : [];
  });
}

// Texto em português com «?» no lugar de uma letra acentuada, ex.: «n?o», «avalia??o».
// Literais com «/», «=» ou «&» são URLs com query string.
const ACENTO_PERDIDO = /"(?![^"\n]*[/=&])[^"\n]*[A-Za-zÀ-ÿ]\?[a-zà-ÿ?][^"\n]*"/;

describe("codificação do código-fonte", () => {
  const todos = ficheiros("src");

  it("não tem o carácter de substituição U+FFFD", () => {
    expect(todos.filter((f) => readFileSync(f, "utf8").includes("\uFFFD"))).toEqual([]);
  });

  it("não tem acentos substituídos por «?» em texto", () => {
    expect(todos.filter((f) => readFileSync(f, "utf8").split("\n").some((l) => ACENTO_PERDIDO.test(l)))).toEqual([]);
  });
});
