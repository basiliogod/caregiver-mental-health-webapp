import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { test, expect } from "./fixtures";

type Page = import("@playwright/test").Page;

// Com Cache Components as rotas visitadas ficam no DOM, escondidas (Activity):
// os seletores que não usam a árvore de acessibilidade filtram os visíveis.
const visivel = (page: Page, selector: string) =>
  page.locator(selector).filter({ visible: true });
const texto = (page: Page, value: string | RegExp) =>
  page.getByText(value).filter({ visible: true });
const titulo = (page: Page) => page.getByRole("heading", { level: 1 });
const botao = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const toast = (page: Page) => visivel(page, ".app-toast");
const passo = (page: Page) => visivel(page, ".pessoa-passo");
const semViolacoes = async (page: Page) =>
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);

test("perfil: conta, modo escuro e atalhos", async ({ account, app, page }, info) => {
  const nome = `Ana-${account.id.slice(0, 6)}`;
  await app.sql.query("UPDATE utilizadores SET username=$1 WHERE id=$2", [
    nome,
    account.id,
  ]);
  await page.goto("/perfil");
  await expect(titulo(page)).toHaveText("O teu perfil");
  await expect(page.getByRole("heading", { name: nome })).toBeVisible();
  await expect(texto(page, "Conta de cuidador")).toBeVisible();
  await semViolacoes(page);
  await page.screenshot({ path: info.outputPath("m0-perfil.png") });

  // Modo escuro: o interruptor alterna o tema e o texto de estado.
  const modo = page.getByRole("switch", { name: "Modo escuro" });
  await expect(modo).not.toBeChecked();
  await expect(texto(page, "Desativado")).toBeVisible();
  await modo.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(modo).toBeChecked();
  await expect(texto(page, "Ativado")).toBeVisible();
  await semViolacoes(page);
  await modo.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  // Atalhos e retroceder.
  await page.getByRole("link", { name: /Histórico de dados/ }).click();
  await expect(page).toHaveURL(/\/perfil\/historico$/);
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.getByRole("link", { name: /Perfil da pessoa cuidada/ }).click();
  await expect(page).toHaveURL(/\/perfil\/pessoas$/);
  await page.getByRole("link", { name: "Voltar" }).click();
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page).toHaveURL(/\/inicio$/);
});

test("pessoa cuidada: adicionar, editar e remover", async ({ account, app, page }, info) => {
  const shot = (name: string) =>
    page.screenshot({ path: info.outputPath(`${name}.png`) });
  await page.goto("/perfil/pessoas");
  await expect(titulo(page)).toHaveText("Pessoa cuidada");
  await expect(texto(page, "Ainda não registaste ninguém")).toBeVisible();
  await expect(texto(page, "Dados de saúde sensíveis")).toBeVisible();

  // Passo 1: validação e dados básicos.
  await page.getByRole("link", { name: "+ Adicionar pessoa cuidada" }).click();
  await expect(page).toHaveURL(/\/perfil\/pessoas\/nova$/);
  await expect(passo(page)).toHaveText(/NOVA PESSOA CUIDADA.*PASSO 1\/4/);
  await expect(titulo(page)).toHaveText("Dados básicos");
  await botao(page, "Seguinte").click();
  await expect(texto(page, "Indica o nome (mínimo 2 caracteres).")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Nome" })).toBeFocused();
  await page.getByRole("textbox", { name: "Nome" }).fill("Maria");
  // O erro de cada campo desaparece logo que é corrigido.
  await expect(texto(page, "Indica o nome (mínimo 2 caracteres).")).toHaveCount(0);
  await expect(texto(page, "Indica uma idade entre 0 e 130 anos.")).toBeVisible();
  await page.getByRole("textbox", { name: "Idade" }).fill("8a2");
  await expect(page.getByRole("textbox", { name: "Idade" })).toHaveValue("82");
  await botao(page, "Feminino").click();
  await expect(botao(page, "Feminino")).toHaveAttribute("aria-pressed", "true");
  await shot("m0-passo1");
  await botao(page, "Seguinte").click();

  // Passo 2: escolher zonas na silhueta.
  await expect(passo(page)).toHaveText(/PASSO 2\/4/);
  await expect(titulo(page)).toHaveText("Problemas físicos");
  await expect(titulo(page)).toBeFocused();
  await expect(
    texto(page, "Toca na parte do corpo onde existem problemas ou deficiências."),
  ).toBeVisible();
  await semViolacoes(page);
  await shot("m0-passo2-escolher");
  await page.getByRole("button", { name: "Braço direito (Braços)" }).click();
  await expect(texto(page, "Zona selecionada: Braços")).toBeVisible();
  await expect(botao(page, "Guardar zona")).toBeDisabled();
  const observacao = page.getByRole("textbox", { name: "Que problemas existem em «Braços»?" });
  await observacao.fill("Tremores na mão direita");
  await botao(page, "Fraqueza").click();
  await expect(observacao).toHaveValue("Tremores na mão direita; Fraqueza");
  await expect(botao(page, "Fraqueza")).toHaveAttribute("aria-pressed", "true");
  await shot("m0-passo2-zona");
  await botao(page, "Guardar zona").click();

  await expect(
    texto(page, "Toca noutra parte do corpo para registar mais problemas."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Editar Braços/ })).toBeVisible();
  await botao(page, "+ Adicionar outra zona").click();
  // O centro da forma é o espaço entre as pernas: toca-se na perna esquerda.
  await page.getByRole("button", { name: "Pernas" }).click({ position: { x: 12, y: 60 } });
  await page
    .getByRole("textbox", { name: "Que problemas existem em «Pernas»?" })
    .fill("Dificuldade em andar sem apoio");
  await botao(page, "Guardar zona").click();
  // Cancelar uma zona nova não a regista.
  // As zonas também se escolhem pelo teclado.
  await page.getByRole("button", { name: "Tronco", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(texto(page, "Zona selecionada: Tronco")).toBeVisible();
  await botao(page, "Dor").click();
  await botao(page, "Cancelar").click();
  await expect(visivel(page, ".pessoa-zona")).toHaveCount(2);
  await shot("m0-passo2-zonas");
  await botao(page, "Seguinte").click();

  // Passo 3: doenças escritas e sugeridas.
  await expect(titulo(page)).toHaveText("Doenças");
  const doenca = page.getByRole("textbox", { name: "Doença" });
  await doenca.fill("Diabetes tipo 2");
  await doenca.press("Enter");
  await expect(doenca).toHaveValue("");
  await botao(page, "Hipertensão").count().then((n) => expect(n).toBe(0));
  await botao(page, "AVC").click();
  await expect(botao(page, "AVC")).toHaveAttribute("aria-pressed", "true");
  await doenca.fill("diabetes TIPO 2");
  await botao(page, "Adicionar").click();
  await expect(visivel(page, ".pessoa-doenca")).toHaveCount(2);
  await botao(page, "Remover AVC").click();
  await expect(visivel(page, ".pessoa-doenca")).toHaveText(["Diabetes tipo 2×"]);
  await shot("m0-passo3");
  await botao(page, "Seguinte").click();

  // Passo 4: resumo, editar um passo e confirmar.
  await expect(titulo(page)).toHaveText("Resumo do perfil");
  const resumo = (nome: string) => page.getByRole("region", { name: nome });
  await expect(resumo("Dados básicos")).toContainText("Nome: Maria");
  await expect(resumo("Dados básicos")).toContainText("Idade: 82 anos · Sexo: Feminino");
  await expect(resumo("Problemas físicos")).toContainText(
    "Braços: tremores na mão direita; Fraqueza",
  );
  await expect(resumo("Problemas físicos")).toContainText(
    "Pernas: dificuldade em andar sem apoio",
  );
  await expect(resumo("Doenças")).toContainText("Diabetes tipo 2");
  await semViolacoes(page);
  await shot("m0-resumo");
  await botao(page, "Editar dados básicos").click();
  await expect(titulo(page)).toHaveText("Dados básicos");
  await expect(page.getByRole("textbox", { name: "Nome" })).toHaveValue("Maria");
  for (let i = 0; i < 3; i++) await botao(page, "Seguinte").click();
  await botao(page, "Confirmar e adicionar pessoa").click();

  await expect(titulo(page)).toHaveText("Maria foi adicionada");
  await shot("m0-adicionada");
  const guardada = await app.sql.query(
    `SELECT p.nome, p.idade, p.sexo, p.doencas,
            array_agg(f.zona || '=' || f.observacao ORDER BY f.zona) AS zonas
       FROM pessoas_cuidadas p JOIN problemas_fisicos f ON f."pessoaCuidadaId" = p.id
      WHERE p."cuidadorId" = $1 GROUP BY p.id`,
    [account.id],
  );
  expect(guardada.rows).toEqual([
    {
      nome: "Maria",
      idade: 82,
      sexo: "FEMININO",
      doencas: ["Diabetes tipo 2"],
      zonas: [
        "Braços=Tremores na mão direita; Fraqueza",
        "Pernas=Dificuldade em andar sem apoio",
      ],
    },
  ]);

  await page.getByRole("link", { name: "Ver pessoas cuidadas" }).click();
  await expect(page).toHaveURL(/\/perfil\/pessoas$/);
  const cartao = visivel(page, ".pessoa-item");
  await expect(cartao).toHaveCount(1);
  await expect(cartao).toContainText("Maria");
  await expect(cartao).toContainText("82 anos · Feminino");
  await expect(cartao).toContainText("2 zonas do corpo · 1 doença");
  await semViolacoes(page);
  await shot("m0-lista");

  // Voltar a "nova" começa limpo (a rota preservada é reiniciada).
  await page.getByRole("link", { name: "+ Adicionar pessoa cuidada" }).click();
  await expect(passo(page)).toHaveText(/PASSO 1\/4/);
  await expect(page.getByRole("textbox", { name: "Nome" })).toHaveValue("");
  await page.getByRole("link", { name: "Cancelar" }).click();
  await expect(page).toHaveURL(/\/perfil\/pessoas$/);

  // Editar: o assistente abre com os dados guardados.
  await cartao.getByRole("link", { name: "Editar" }).click();
  await expect(passo(page)).toHaveText(/EDITAR PESSOA CUIDADA.*PASSO 1\/4/);
  await expect(page.getByRole("textbox", { name: "Nome" })).toHaveValue("Maria");
  await page.getByRole("textbox", { name: "Nome" }).fill("Maria José");
  await botao(page, "Seguinte").click();
  await page.getByRole("button", { name: /^Editar Pernas/ }).click();
  await botao(page, "Remover esta zona").click();
  await expect(visivel(page, ".pessoa-zona")).toHaveCount(1);
  await botao(page, "Seguinte").click();
  await botao(page, "Seguinte").click();
  await botao(page, "Guardar alterações").click();
  await expect(titulo(page)).toHaveText("O perfil de Maria José foi atualizado");
  await page.getByRole("link", { name: "Ver pessoas cuidadas" }).click();
  await expect(cartao).toContainText("Maria José");
  await expect(cartao).toContainText("1 zona do corpo · 1 doença");

  // Eliminar com confirmação, a partir do assistente de edição.
  await cartao.getByRole("link", { name: "Editar" }).click();
  for (let i = 0; i < 3; i++) await botao(page, "Seguinte").click();
  await botao(page, "Eliminar pessoa cuidada").click();
  const dialogo = page.getByRole("alertdialog");
  await expect(dialogo).toContainText("Eliminar Maria José?");
  await dialogo.getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/\/perfil\/pessoas$/);
  await expect(toast(page)).toContainText("Pessoa cuidada eliminada");
  await expect(texto(page, "Ainda não registaste ninguém")).toBeVisible();
  const restantes = await app.sql.query(
    'SELECT count(*)::int AS n FROM pessoas_cuidadas WHERE "cuidadorId" = $1',
    [account.id],
  );
  expect(restantes.rows[0].n).toBe(0);
});

test("pessoa cuidada: eliminar a partir do cartão da lista", async ({
  account,
  app,
  page,
}, info) => {
  const pessoa = async (nome: string) =>
    app.sql.query(
      `INSERT INTO pessoas_cuidadas (id,nome,idade,sexo,doencas,"cuidadorId") VALUES ($1,$2,80,'MASCULINO',ARRAY['AVC'],$3)`,
      [randomUUID(), nome, account.id],
    );
  await pessoa("João");
  await pessoa("Rui");

  await page.goto("/perfil/pessoas");
  const cartoes = visivel(page, ".pessoa-item");
  await expect(cartoes).toHaveCount(2);
  const joao = cartoes.filter({ hasText: "João" });
  await expect(joao.getByRole("button", { name: "Eliminar" })).toBeVisible();
  await semViolacoes(page);
  await page.screenshot({ path: info.outputPath("m0-lista-eliminar.png") });

  // Cancelar não elimina nada.
  await joao.getByRole("button", { name: "Eliminar" }).click();
  const dialogo = page.getByRole("alertdialog");
  await expect(dialogo).toContainText("Eliminar João?");
  await expect(dialogo).toContainText("Esta ação é irreversível.");
  await page.screenshot({ path: info.outputPath("m0-lista-confirmar.png") });
  await dialogo.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(cartoes).toHaveCount(2);

  // Confirmar elimina só essa pessoa.
  await joao.getByRole("button", { name: "Eliminar" }).click();
  await dialogo.getByRole("button", { name: "Eliminar" }).click();
  await expect(toast(page)).toContainText("Pessoa cuidada eliminada");
  await expect(cartoes).toHaveCount(1);
  await expect(cartoes).toContainText("Rui");
  const restantes = await app.sql.query(
    'SELECT nome FROM pessoas_cuidadas WHERE "cuidadorId" = $1',
    [account.id],
  );
  expect(restantes.rows).toEqual([{ nome: "Rui" }]);
  await page.reload();
  await expect(cartoes).toHaveCount(1);

  // Com a última pessoa eliminada, a lista mostra o estado vazio.
  await cartoes.getByRole("button", { name: "Eliminar" }).click();
  await dialogo.getByRole("button", { name: "Eliminar" }).click();
  await expect(texto(page, "Ainda não registaste ninguém")).toBeVisible();
});

test("histórico de dados: apagar uma conversa e limpar registos", async ({
  account,
  app,
  page,
}, info) => {
  const conversa = async (minutosAtras: number, mensagem: string | null) => {
    const id = randomUUID();
    await app.sql.query(
      `INSERT INTO conversas (id,"dataInicio",ativa,"cuidadorId") VALUES ($1, now() - make_interval(mins => $2), false, $3)`,
      [id, minutosAtras, account.id],
    );
    await app.sql.query(
      `INSERT INTO mensagens (id,conteudo,remetente,"dataHoraMensagem","conversaId") VALUES ($1,'Olá! Como te sentes?','ASSISTENTE',now(),$2)`,
      [randomUUID(), id],
    );
    if (mensagem)
      await app.sql.query(
        `INSERT INTO mensagens (id,conteudo,remetente,"dataHoraMensagem","conversaId") VALUES ($1,$2,'UTILIZADOR',now(),$3)`,
        [randomUUID(), mensagem, id],
      );
  };
  await conversa(5, "Estou cansada e com muitas tarefas hoje");
  await conversa(60, null);
  for (const [nivel, stress] of [["BOM", 2], ["BAIXO", 4]] as const)
    await app.sql.query(
      `INSERT INTO registos_humor (id,"dataHora",nivel,"nivelStress","cuidadorId") VALUES ($1,now(),$2,$3,$4)`,
      [randomUUID(), nivel, stress, account.id],
    );

  await page.goto("/perfil/historico");
  await expect(titulo(page)).toHaveText("Histórico de dados");
  const tab = (nome: string) => page.getByRole("tab", { name: nome });
  await expect(tab("Conversas")).toHaveAttribute("aria-selected", "true");
  const itens = visivel(page, ".historico-item");
  await expect(itens).toHaveCount(2);
  await expect(itens.first()).toContainText(/Hoje · \d\d:\d\d/);
  await expect(itens.first()).toContainText("«Estou cansada e com muitas tarefas hoje»");
  await expect(itens.nth(1)).toContainText("Conversa sem mensagens");
  await semViolacoes(page);
  await page.screenshot({ path: info.outputPath("m0-historico.png") });

  // Apagar uma conversa, com confirmação (cancelar não apaga).
  await itens.nth(1).getByRole("button", { name: /^Apagar/ }).click();
  const dialogo = page.getByRole("alertdialog");
  await expect(dialogo).toContainText("Apagar esta conversa?");
  await dialogo.getByRole("button", { name: "Cancelar" }).click();
  await expect(itens).toHaveCount(2);
  await itens.nth(1).getByRole("button", { name: /^Apagar/ }).click();
  await dialogo.getByRole("button", { name: "Apagar" }).click();
  await expect(toast(page)).toContainText("Conversa apagada");
  await expect(itens).toHaveCount(1);

  // Registos de ânimo (teclado entre separadores) e limpar tudo.
  await tab("Conversas").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab("Registos de ânimo")).toHaveAttribute("aria-selected", "true");
  await expect(tab("Registos de ânimo")).toBeFocused();
  await expect(itens).toHaveCount(2);
  await expect(itens.filter({ hasText: "Humor: Mal · Stress: Elevado" })).toHaveCount(1);
  await botao(page, "Limpar todo o histórico").click();
  await expect(dialogo).toContainText("Apagar todo o histórico?");
  await expect(dialogo).toContainText("Todos os registos de ânimo serão removidos");
  await page.screenshot({ path: info.outputPath("m0-confirmar.png") });
  await dialogo.getByRole("button", { name: "Apagar" }).click();
  await expect(toast(page)).toContainText("Registos apagados");
  await expect(texto(page, "Ainda não tens registos de ânimo.")).toBeVisible();
  await expect(botao(page, "Limpar todo o histórico")).toHaveCount(0);

  await page.reload();
  await expect(itens).toHaveCount(1);
  const contagens = await app.sql.query(
    `SELECT (SELECT count(*) FROM conversas WHERE "cuidadorId"=$1)::int AS conversas,
            (SELECT count(*) FROM registos_humor WHERE "cuidadorId"=$1)::int AS registos`,
    [account.id],
  );
  expect(contagens.rows[0]).toEqual({ conversas: 1, registos: 0 });
});

test("eliminar todos os dados termina a conta", async ({ account, app, page }) => {
  await page.goto("/perfil");
  await botao(page, "Eliminar todos os meus dados").click();
  const dialogo = page.getByRole("alertdialog");
  await expect(dialogo).toContainText("Eliminar todos os teus dados?");
  await dialogo.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialogo).toHaveCount(0);
  await botao(page, "Eliminar todos os meus dados").click();
  await dialogo.getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/\/login\?conta=eliminada$/);
  await expect(
    page.getByText("A tua conta e todos os teus dados foram eliminados."),
  ).toBeVisible();
  const utilizador = await app.sql.query(
    "SELECT count(*)::int AS n FROM utilizadores WHERE id=$1",
    [account.id],
  );
  expect(utilizador.rows[0].n).toBe(0);
  // Sem sessão, a área do cuidador volta ao login.
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login/);
});
