/**
 * API em memória usada no modo de pré-visualização. Responde aos mesmos URLs
 * e formatos que as rotas reais; o estado repõe-se ao recarregar a página.
 */
export interface MockResponse {
  status: number;
  json: unknown;
}

interface Alerta {
  id: string;
  estado: string;
  nivelRisco: string;
  motivoAlerta: string;
  pseudonimo: string;
  diasDesdeRegisto: number;
  notaInterna: string | null;
}

const DAY = 86400000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

const recursos = [
  {
    id: "r1",
    nome: "Linha de apoio psicológico",
    categoria: "APOIO_PSICOLOGICO",
    contactoTelefonico: "808 24 24 24",
    localizacao: "Nacional",
    descricao: "Todos os dias · 24h",
    gratuito: true,
  },
  {
    id: "r2",
    nome: "Associação de Cuidadores [Local]",
    categoria: "ASSOCIACAO_CUIDADORES",
    contactoTelefonico: "253 123 456",
    localizacao: "Rua do Souto, 12, Braga",
    descricao: "Seg–Sex · 9h–18h",
    gratuito: true,
  },
  {
    id: "r3",
    nome: "Apoio domiciliário [Local]",
    categoria: "SERVICO_SOCIAL",
    contactoTelefonico: "253 654 321",
    localizacao: "Av. da Liberdade, 100, Braga",
    descricao: "Seg–Sáb · 8h–20h",
    gratuito: false,
  },
];

const alertas: Alerta[] = [
  {
    id: "a1",
    estado: "PENDENTE",
    nivelRisco: "RISCO_ALTO",
    motivoAlerta:
      "Humor médio de 1.8/5 nos últimos 5 registos | Stress elevado (>= 4/5) em 3 registos consecutivos",
    pseudonimo: "Cuidador #0412",
    diasDesdeRegisto: 1,
    notaInterna: null,
  },
  {
    id: "a2",
    estado: "PENDENTE",
    nivelRisco: "RISCO_ALTO",
    motivoAlerta:
      "Humor médio de 2.0/5 nos últimos 4 registos | Stress elevado (>= 4/5) em 2 registos consecutivos",
    pseudonimo: "Cuidador #0388",
    diasDesdeRegisto: 0,
    notaInterna: null,
  },
  {
    id: "a3",
    estado: "PENDENTE",
    nivelRisco: "RISCO_MEDIO",
    motivoAlerta: "Stress elevado (>= 4/5) em 2 registos consecutivos",
    pseudonimo: "Cuidador #0275",
    diasDesdeRegisto: 9,
    notaInterna: null,
  },
  {
    id: "a4",
    estado: "CONTACTADO",
    nivelRisco: "RISCO_MEDIO",
    motivoAlerta: "Humor médio de 2.0/5 nos últimos 3 registos",
    pseudonimo: "Cuidador #0301",
    diasDesdeRegisto: 3,
    notaInterna: "Contactado por email.",
  },
];

const HUMOR = [4.5, 4, 4.5, 3, 3.5, 2.5, 3, 2.5, 3, 2, 2.5, 2, 2.5];
const EMAIL = "ana.cuidadora@email.com";

const resumo = (a: Alerta) => ({
  id: a.id,
  dataDetecao: ago(1),
  motivoAlerta: a.motivoAlerta,
  estado: a.estado,
  notaInterna: a.notaInterna,
  nivelRisco: a.nivelRisco,
  cuidador: {
    id: `c-${a.id}`,
    pseudonimo: a.pseudonimo,
    contactoOfuscado: "a***@email.com",
    ultimoRegistoEm: ago(a.diasDesdeRegisto),
  },
});

const ok = (json: unknown, status = 200): MockResponse => ({ status, json });
const fail = (status: number, error: string): MockResponse => ({
  status,
  json: { error },
});

function handleAlertas(
  path: string,
  method: string,
  query: URLSearchParams,
  body: Record<string, unknown>,
) {
  const id = path.split("/cuidadores-risco/")[1];
  if (!id) {
    const filtro = query.get("filtro") ?? "por_contactar";
    const lista = alertas.filter((a) =>
      filtro === "todos"
        ? true
        : filtro === "contactados"
          ? a.estado !== "PENDENTE"
          : a.estado === "PENDENTE",
    );
    return ok({
      totalPorContactar: alertas.filter((a) => a.estado === "PENDENTE").length,
      totalAlertas: lista.length,
      alertas: lista.map(resumo),
    });
  }
  const alerta = alertas.find((a) => a.id === id);
  if (!alerta) return fail(404, "Alerta de risco não encontrado.");
  if (method === "PATCH" || method === "PUT") {
    if (typeof body.estado === "string") alerta.estado = body.estado;
    if (typeof body.notaInterna === "string")
      alerta.notaInterna = body.notaInterna.trim() || null;
    return ok({ message: "Acompanhamento atualizado com sucesso.", alerta });
  }
  const base = resumo(alerta);
  return ok({
    alerta: {
      id: base.id,
      dataDetecao: base.dataDetecao,
      motivos: alerta.motivoAlerta.split(" | "),
      estado: alerta.estado,
      notaInterna: alerta.notaInterna,
      nivelRisco: alerta.nivelRisco,
      cuidador: {
        id: base.cuidador.id,
        pseudonimo: base.cuidador.pseudonimo,
        contactoOfuscado: base.cuidador.contactoOfuscado,
        contactoEmail: EMAIL,
      },
      // 13 dias com registo e hoje sem registo, para mostrar a barra vazia.
      evolucao14Dias: HUMOR.map((humor, index) => ({
        data: ago(13 - index).slice(0, 10),
        humor,
        stress: 4,
      })),
    },
  });
}

function handleRecursos(
  path: string,
  method: string,
  body: Record<string, unknown>,
) {
  const id = path.split("/recursos/")[1];
  if (!id) {
    if (method === "POST") {
      const recurso = {
        id: `r${Date.now()}`,
        gratuito: true,
        localizacao: null,
        ...body,
      } as unknown as (typeof recursos)[number];
      recursos.push(recurso);
      return ok({ message: "Recurso guardado com sucesso.", recurso }, 201);
    }
    return ok({ total: recursos.length, recursos });
  }
  const index = recursos.findIndex((r) => r.id === id);
  if (index < 0) return fail(404, "Recurso não encontrado.");
  if (method === "DELETE") {
    recursos.splice(index, 1);
    return ok({ message: "Recurso removido com sucesso." });
  }
  if (method === "PUT" || method === "PATCH")
    recursos[index] = {
      ...recursos[index],
      ...body,
    } as (typeof recursos)[number];
  return ok({ recurso: recursos[index] });
}

export async function mockRequest(
  url: string,
  method: string,
  body: unknown,
): Promise<MockResponse> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const { pathname, searchParams } = new URL(url, "http://preview.local");
  const data = (body ?? {}) as Record<string, unknown>;
  if (pathname.startsWith("/api/admin/cuidadores-risco"))
    return handleAlertas(pathname, method, searchParams, data);
  if (pathname.startsWith("/api/recursos"))
    return handleRecursos(pathname, method, data);
  if (pathname.startsWith("/api/auth/logout"))
    return ok({ message: "Sessão terminada com sucesso." });
  return fail(404, "Pedido não suportado no modo de pré-visualização.");
}
