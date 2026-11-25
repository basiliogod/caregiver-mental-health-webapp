import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { test, expect, type App } from "./fixtures";

type Page = import("@playwright/test").Page;

// Com Cache Components as rotas visitadas ficam no DOM, escondidas (Activity):
// os seletores que não usam a árvore de acessibilidade filtram os visíveis.
const toast = (page: Page) =>
  page.locator(".app-toast").filter({ visible: true });
const cartoes = (page: Page) =>
  page.locator(".recurso-card").filter({ visible: true });
const cartao = (page: Page, nome: string) =>
  cartoes(page).filter({ has: page.getByRole("heading", { name: nome }) });
const filtro = (page: Page, nome: string) =>
  page.getByRole("button", { name: nome, exact: true });

async function criarRecurso(
  app: App,
  dados: {
    nome: string;
    categoria: string;
    contacto: string;
    localizacao?: string;
    horario?: string;
  },
) {
  const id = randomUUID();
  await app.sql.query(
    'INSERT INTO recursos_apoio (id,nome,categoria,"contactoTelefonico",localizacao,horario,descricao) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [
      id,
      dados.nome,
      dados.categoria,
      dados.contacto,
      dados.localizacao ?? null,
      dados.horario ?? null,
      "Recurso de teste",
    ],
  );
  return id;
}

// O Chromium sem interface não tem marcador: as ligações tel: ficam
// registadas em vez de navegar, sem impedir os handlers da página.
async function intercetarChamadas(page: Page) {
  await page.addInitScript(() => {
    const w = window as typeof window & { __chamadas: string[] };
    w.__chamadas = [];
    document.addEventListener(
      "click",
      (event) => {
        const link = (event.target as Element).closest('a[href^="tel:"]');
        if (!link) return;
        event.preventDefault();
        w.__chamadas.push(link.getAttribute("href")!);
      },
      true,
    );
  });
}
const chamadas = (page: Page) =>
  page.evaluate(
    () => (window as typeof window & { __chamadas: string[] }).__chamadas,
  );

test("ciclo do diretório de recursos: pesquisar, filtrar, abrir, ligar e copiar", async ({
  account,
  app,
  page,
  context,
}, testInfo) => {
  expect(account.id).toBeTruthy();
  const shot = (name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
  const sufixo = randomUUID().slice(0, 6);
  const linha = `Linha de apoio psicológico ${sufixo}`;
  const associacao = `Associação de Cuidadores ${sufixo}`;
  const domicilio = `Apoio domiciliário ${sufixo}`;
  await criarRecurso(app, {
    nome: linha,
    categoria: "APOIO_PSICOLOGICO",
    contacto: "800 200 434",
    localizacao: "Nacional",
    horario: "Atendimento: 24 horas",
  });
  const idAssociacao = await criarRecurso(app, {
    nome: associacao,
    categoria: "ASSOCIACAO_CUIDADORES",
    contacto: "+351 234 567 890",
    localizacao: "Ílhavo",
    horario: "Seg–Sex · 09:00–18:00",
  });
  await criarRecurso(app, {
    nome: domicilio,
    categoria: "SERVICO_SOCIAL",
    contacto: "234 000 111",
    localizacao: "Aveiro",
    horario: "Seg–Sáb · 08:00–20:00",
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await intercetarChamadas(page);

  // Lista com todos os recursos e o separador ativo.
  await page.goto("/recursos");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Recursos e rede de apoio",
  );
  await expect(page.locator('.nav-item[aria-current="page"]')).toHaveText(
    "Recursos",
  );
  await expect(filtro(page, "Todos")).toHaveAttribute("aria-pressed", "true");
  await expect(filtro(page, "Apoio psicológico")).toBeVisible();
  await expect(filtro(page, "Associações locais")).toBeVisible();
  await expect(filtro(page, "Apoio domiciliário")).toBeVisible();
  for (const nome of [linha, associacao, domicilio])
    await expect(cartao(page, nome)).toBeVisible();
  await expect(cartao(page, linha)).toContainText(
    "Apoio psicológico · Nacional",
  );
  await expect(cartao(page, linha)).toContainText("Atendimento: 24 horas");
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await shot("m4-recursos");

  // Filtrar por categoria.
  await filtro(page, "Associações locais").click();
  await expect(filtro(page, "Associações locais")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(filtro(page, "Todos")).toHaveAttribute("aria-pressed", "false");
  await expect(cartao(page, associacao)).toBeVisible();
  await expect(cartao(page, linha)).toHaveCount(0);
  await expect(cartao(page, domicilio)).toHaveCount(0);

  // Pesquisa sem acentos combinada com o filtro: sem resultados.
  const pesquisa = page.getByRole("searchbox", {
    name: "Pesquisar serviços e associações",
  });
  await pesquisa.fill(`domiciliario ${sufixo}`);
  await expect(
    page.getByRole("heading", { name: "Nenhum recurso encontrado" }),
  ).toBeVisible();
  // O número de resultados é anunciado aos leitores de ecrã.
  await expect(page.locator('.recursos-resultados p[role="status"]')).toHaveText(
    "Nenhum recurso encontrado.",
  );
  await page.getByRole("button", { name: "Limpar pesquisa e filtros" }).click();
  await expect(pesquisa).toHaveValue("");
  await expect(filtro(page, "Todos")).toHaveAttribute("aria-pressed", "true");

  // Pesquisa sem acentos encontra o recurso.
  await pesquisa.fill(`domiciliario ${sufixo}`);
  await expect(cartoes(page)).toHaveCount(1);
  await expect(cartao(page, domicilio)).toBeVisible();
  await pesquisa.fill("");

  // Ligar diretamente a partir da lista.
  await page.getByRole("link", { name: `Ligar para ${linha}` }).click();
  await expect(toast(page)).toContainText("A ligar…");
  await expect(toast(page)).toContainText("A iniciar a chamada.");
  expect(await chamadas(page)).toEqual(["tel:800200434"]);
  await expect(page).toHaveURL(/\/recursos$/);

  // Abrir o detalhe tocando no cartão.
  await cartao(page, associacao).click();
  await expect(page).toHaveURL(new RegExp(`/recursos/${idAssociacao}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(associacao);
  await expect(page.getByText("Associações locais").filter({ visible: true }))
    .toBeVisible();
  const info = page.locator(".recurso-info").filter({ visible: true });
  await expect(info).toContainText("HorárioSeg–Sex · 09:00–18:00");
  await expect(info).toContainText("LocalizaçãoÍlhavo");
  await expect(info).toContainText("Contacto+351 234 567 890");
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await shot("m4-detalhe");

  // Ligar a partir do detalhe.
  await page.getByRole("link", { name: "Ligar", exact: true }).click();
  await expect(toast(page)).toContainText("A ligar…");
  expect((await chamadas(page)).at(-1)).toBe("tel:+351234567890");
  await shot("m4-a-ligar");

  // Copiar número.
  await page.getByRole("button", { name: "Copiar número" }).click();
  await expect(toast(page)).toContainText("Número copiado");
  await expect(toast(page)).toContainText(
    "O contacto está na área de transferência.",
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "+351 234 567 890",
  );
  await shot("m4-numero-copiado");

  // Retroceder volta à lista.
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page).toHaveURL(/\/recursos$/);
  await expect(cartao(page, linha)).toBeVisible();
});

test("um recurso inexistente mostra a página de não encontrado", async ({
  account,
  page,
}) => {
  expect(account.id).toBeTruthy();
  await page.goto(`/recursos/${randomUUID()}`);
  await expect(
    page.getByText("This page could not be found.").filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Copiar número" })).toHaveCount(
    0,
  );
});
