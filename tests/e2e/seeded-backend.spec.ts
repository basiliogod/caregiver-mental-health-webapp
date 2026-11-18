import { expect, test } from "@playwright/test";
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { obterPasswordSeed } from "../../prisma/seed-password";

test.skip(
  !process.env.DATABASE_URL,
  "Os testes HTTP requerem DATABASE_URL e a BD semeada.",
);

test("percurso HTTP, relações, isolamento e eliminação de conta", async ({
  page,
  playwright,
}) => {
  const email = `verificacao.${Date.now()}@example.test`;
  const password = randomBytes(32).toString("base64url");
  const registo = await page.request.post("/api/auth/register", {
    data: {
      email,
      password,
      username: `teste_${Date.now()}`,
      consentimentoAnonimizacao: true,
    },
  });
  expect(registo.status()).toBe(201);

  const humor = await page.request.post("/api/humor", {
    data: {
      nivel: "BOM",
      nivelStress: 2,
      tagsContexto: ["CANSACO"],
      notasOpcionais: "Registo através da API autenticada",
    },
  });
  expect(humor.status()).toBe(201);
  const { registo: entry } = await humor.json();
  const historico = await page.request.get(
    "/api/humor?contexto=CANSACO&nivel=4",
  );
  expect((await historico.json()).registos).toHaveLength(1);
  const invalid = await page.request.post("/api/humor", {
    data: { nivel: "BOM", nivelStress: 6, tagsContexto: [] },
  });
  expect(invalid.status()).toBe(400);

  await page.goto("/bem-estar?scenario=live");
  await page.getByRole("link", { name: "Ver detalhes", exact: true }).click();
  await expect(
    page.getByText("Registo através da API autenticada"),
  ).toBeVisible();
  await page.goto("/bem-estar/evolucao?scenario=live");
  await expect(
    page.getByRole("heading", { name: "Já tens um registo" }),
  ).toBeVisible();

  const lembreteInput = {
    descricao: "Beber água e alongar",
    ativo: true,
    frequenciaDias: [1, 3, 5],
    horarios: ["10:30", "16:00"],
  };
  const primeiro = await page.request.post("/api/lembretes", {
    data: lembreteInput,
  });
  expect(primeiro.status()).toBe(201);
  const { lembrete } = await primeiro.json();
  expect(
    (
      await page.request.post("/api/lembretes", {
        data: { ...lembreteInput, descricao: "Respirar devagar" },
      })
    ).status(),
  ).toBe(201);
  expect(
    (await (await page.request.get("/api/lembretes")).json()).lembretes,
  ).toHaveLength(2);
  expect(
    (
      await page.request.put(`/api/lembretes/${lembrete.id}`, {
        data: { ...lembreteInput, ativo: false },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.post("/api/lembretes", {
        data: { ...lembreteInput, horarios: ["25:00"] },
      })
    ).status(),
  ).toBe(400);

  const pessoaResponse = await page.request.post("/api/dependentes", {
    data: {
      nome: "Pessoa de teste",
      idade: 70,
      sexo: "OUTRO",
      doencas: ["Artrose"],
      problemasFisicos: [
        { zona: "Braços", observacao: "Desconforto ao levantar o braço" },
        { zona: "Pernas", observacao: "Dificuldade a caminhar" },
      ],
    },
  });
  expect(pessoaResponse.status()).toBe(201);
  const { dependente } = await pessoaResponse.json();
  expect(dependente.problemasFisicos).toHaveLength(2);
  const edit = await page.request.put(`/api/dependentes/${dependente.id}`, {
    data: {
      problemasFisicos: [
        { zona: "Pernas", observacao: "Melhoria da mobilidade" },
      ],
    },
  });
  expect(edit.status()).toBe(200);
  expect((await edit.json()).dependente.problemasFisicos).toHaveLength(1);

  const pausa = await page.request.post("/api/chat/micropausa-feedback", {
    data: { avaliacaoFinal: "MELHOR" },
  });
  expect(pausa.status()).toBe(201);
  const { exercicio } = await pausa.json();
  expect(exercicio.conversaId).toBeTruthy();

  const outro = await playwright.request.newContext({
    baseURL: "http://localhost:3000",
  });
  const otherEmail = `outro.${Date.now()}@example.test`;
  try {
    expect(
      (
        await outro.post("/api/auth/register", {
          data: {
            email: otherEmail,
            password,
            username: `outro_${Date.now()}`,
            consentimentoAnonimizacao: true,
          },
        })
      ).status(),
    ).toBe(201);
    expect((await outro.get(`/api/lembretes/${lembrete.id}`)).status()).toBe(
      404,
    );
    expect((await outro.delete(`/api/humor/${entry.id}`)).status()).toBe(403);
    expect(
      (await outro.get(`/api/dependentes/${dependente.id}`)).status(),
    ).toBe(403);
  } finally {
    await outro.delete("/api/auth/delete-account");
    await outro.dispose();
  }
  expect((await page.request.delete("/api/auth/delete-account")).status()).toBe(
    200,
  );
  expect((await page.request.get("/api/humor")).status()).toBe(401);
});

test("contas semeadas e acompanhamento administrativo", async ({ page }) => {
  const password = obterPasswordSeed();
  expect(
    (
      await page.request.post("/api/auth/login", {
        data: { email: "cuidador@cqc.example.test", password },
      })
    ).status(),
  ).toBe(200);
  expect(
    (await (await page.request.get("/api/humor")).json()).registos,
  ).toHaveLength(80);
  await page.goto(
    "/bem-estar/evolucao?scenario=live&period=quarter&anchor=2026-11-16",
  );
  await expect(page.locator(".chart-frame")).toBeVisible();
  expect(
    (
      await page.request.post("/api/auth/login", {
        data: { email: "admin@cqc.example.test", password },
      })
    ).status(),
  ).toBe(200);
  expect((await page.request.get("/api/humor")).status()).toBe(401);
  const list = await page.request.get(
    "/api/admin/cuidadores-risco?filtro=por_contactar",
  );
  expect(list.status()).toBe(200);
  const alerta = (await list.json()).alertas[0];
  expect(
    alerta,
    "Sem alertas por contactar: voltar a executar `npx prisma db seed`.",
  ).toBeTruthy();
  try {
    const updated = await page.request.patch(
      `/api/admin/cuidadores-risco/${alerta.id}`,
      { data: { estado: "CONTACTADO" } },
    );
    expect(updated.status()).toBe(200);
    const first = (await updated.json()).alerta.contactadoEm;
    expect(first).toBeTruthy();
    const again = await page.request.patch(
      `/api/admin/cuidadores-risco/${alerta.id}`,
      { data: { notaInterna: "Contacto de teste" } },
    );
    expect((await again.json()).alerta.contactadoEm).toBe(first);
    const detail = await page.request.get(
      `/api/admin/cuidadores-risco/${alerta.id}`,
    );
    expect((await detail.json()).alerta).not.toHaveProperty("mensagens");
  } finally {
    // Repõe o alerta para o teste poder repetir-se sem voltar a semear a BD.
    await page.request.patch(`/api/admin/cuidadores-risco/${alerta.id}`, {
      data: { estado: "PENDENTE", notaInterna: alerta.notaInterna ?? "" },
    });
  }
});
