import "server-only";
import type { RecursoApoio as RecursoApoioDb } from "@/generated/prisma/client";
import type { RecursoApoio } from "./recursos";

/** Só os campos que o ecrã do cuidador mostra seguem para o cliente. */
export function paraRecursoApoio(recurso: RecursoApoioDb): RecursoApoio {
  return {
    id: recurso.id,
    nome: recurso.nome,
    categoria: recurso.categoria,
    contactoTelefonico: recurso.contactoTelefonico,
    localizacao: recurso.localizacao,
    horario: recurso.horario,
  };
}
