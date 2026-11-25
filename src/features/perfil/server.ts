import "server-only";
import type { PessoaCuidada } from "./pessoa";
import { ordenarZonas } from "./pessoa";

/** Linha da base de dados → dados que o assistente e a lista precisam. */
export function paraPessoaCuidada(p: {
  id: string;
  nome: string;
  idade: number;
  sexo: PessoaCuidada["sexo"];
  doencas: string[];
  problemasFisicos: { zona: string; observacao: string | null }[];
}): PessoaCuidada {
  return {
    id: p.id,
    nome: p.nome,
    idade: p.idade,
    sexo: p.sexo,
    doencas: p.doencas,
    problemasFisicos: ordenarZonas(
      p.problemasFisicos.map(({ zona, observacao }) => ({ zona, observacao })),
    ),
  };
}
