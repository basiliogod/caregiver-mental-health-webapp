# Cuidar de Quem Cuida

Projeto com Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 e componentes shadcn/ui. A base de dados está configurada para PostgreSQL com Prisma ORM 7.

## Requisitos

- Node.js compatível com o Prisma instalado: `^20.19`, `^22.12` ou `>=24.0`.
- npm.
- Uma instância PostgreSQL acessível, local ou remota, para os comandos que usam a base de dados.

## Instalação e configuração

Executar os comandos na raiz do projeto.

1. Instalar as dependências:

   ```bash
   npm install
   ```

   Para instalar exatamente as versões do `package-lock.json`, por exemplo em CI, usar `npm ci`.

2. Copiar o ficheiro de exemplo para `.env`.

   No Windows (PowerShell):

   ```powershell
   Copy-Item .env.example .env
   ```

   No Linux/macOS:

   ```bash
   cp .env.example .env
   ```

3. Editar o `.env` e definir a ligação à base de dados:

   ```dotenv
   DATABASE_URL="postgresql://UTILIZADOR:PASSWORD@localhost:5432/cuidar_de_quem_cuida?schema=public"
   ```

   Substituir o utilizador, a palavra-passe, o servidor, a porta e o nome da base de dados pelos valores da instância PostgreSQL. Caracteres especiais nas credenciais devem ser codificados para URL. A base de dados de destino deve existir e o utilizador deve ter as permissões necessárias.

   O ficheiro `prisma.config.ts` carrega o `.env` através de `dotenv/config`. Manter `DATABASE_URL` no servidor, sem o prefixo `NEXT_PUBLIC_`.

4. Iniciar a aplicação:

   ```bash
   npm run dev
   ```

   Abrir <http://localhost:3000>.

O schema e as migrações incluem os modelos do domínio. O percurso normal de bem-estar usa as APIs e requer autenticação e PostgreSQL.

## Prisma

A configuração é descoberta automaticamente em `prisma.config.ts`. O schema está em `prisma/schema.prisma` e o cliente é gerado em `src/generated/prisma/`.

Validar o schema:

```bash
npx prisma validate
```

Formatar o schema:

```bash
npx prisma format
```

Aplicar as migrações existentes e gerar o cliente:

```bash
npx prisma migrate deploy
npx prisma generate
```

Para futuras alterações ao schema, criar uma nova migração numa base de dados de desenvolvimento com `npx prisma migrate dev --name nome_da_alteracao` e rever o SQL. A migração de factories interrompe a aplicação se encontrar contextos desconhecidos, escalas inválidas ou exercícios sem conversa, permitindo resolver esses dados antes de repetir o comando.

Para regenerar apenas o cliente, por exemplo depois de obter alterações ao schema:

```bash
npx prisma generate
```

No Prisma 7, executar a geração explicitamente depois das migrações. A geração do cliente não requer uma ligação ativa à base de dados.

Consultar os dados no Prisma Studio:

```bash
npx prisma studio
```

Aplicar migrações existentes noutro ambiente, incluindo produção:

```bash
npx prisma migrate deploy
npx prisma generate
```

Versionar a pasta `prisma/migrations/` quando for criada. O cliente gerado fica fora do Git e deve ser regenerado em cada instalação/build que o utilize.

## Factories e seeders

### O que são e para que servem

Uma **factory** define como criar um registo realista de um modelo, incluindo atributos por defeito, estados e relações. Um **seeder** escolhe os cenários e as quantidades a criar através dessas factories. A organização segue o Laravel, com uma factory por modelo e um seeder a compor o conjunto de dados.

Usamos este sistema para preparar desenvolvimento, testes e demonstrações com dados reproduzíveis e coerentes com as regras do negócio. Por exemplo, uma conversa pertence a um cuidador, inclui mensagens e só fica marcada como crise quando alguma mensagem aciona encaminhamento.

### Estrutura e responsabilidades

| Local | Responsabilidade |
| --- | --- |
| `prisma/schema.prisma` e `prisma/migrations/` | Definir os modelos e versionar a estrutura da BD. |
| `prisma/factories/*.factory.ts` | Definir atributos, estados, relações e validações de cada modelo. |
| `prisma/factories/factory.ts` | Disponibilizar `create`, `createMany`, `count` e criação transacional. |
| `prisma/factories/context.ts` | Preparar Faker, referência temporal, hash de teste e parâmetros de risco partilhados. |
| `prisma/seeders/database.seeder.ts` | Escolher os grupos, as quantidades e as relações do conjunto principal. |
| `prisma/seeders/runner.ts` | Validar o ambiente, bloquear execuções simultâneas, limpar, executar e validar os dados. |
| `prisma/seed.ts` | Ler a configuração do ambiente, criar o cliente Prisma, chamar o executor e apresentar os totais. |
| `prisma.config.ts` | Associar `prisma db seed` ao comando `tsx prisma/seed.ts`. |

### Fluxo de execução e reprodução

1. O ponto de entrada valida o ambiente e prepara o contexto partilhado.
2. O executor inicia uma transação e obtém um bloqueio contra outro seed simultâneo.
3. Os dados aplicacionais são eliminados por ordem de dependências, começando pelas mensagens e restantes registos dependentes. O histórico de migrações é preservado.
4. O seeder cria administradores e recursos, depois cuidadores e os seus dados associados. As factories criam primeiro os registos de que as relações dependem. Os alertas são criados depois do histórico que os justifica.
5. O executor valida as relações e regras de coerência antes de confirmar a transação. Uma falha provoca rollback, repondo os dados anteriores. No fim são apresentados os totais por modelo.

O Faker usa `pt_PT`, com inglês como fallback para dados indisponíveis nesse locale. A seed fixa e a data de referência tornam os dados de domínio e os identificadores reproduzíveis para a mesma configuração e ordem de chamadas. O hash bcrypt varia entre execuções devido ao salt aleatório.

| Variável | Valor por defeito | Utilização |
| --- | --- | --- |
| `SEED_RANDOM` | `20261116` | Inicialização do gerador aleatório. |
| `SEED_REFERENCE_DATE` | `2026-11-16T12:00:00Z` | Referência das datas. Atualizar para aproximar a demonstração do dia de utilização. |
| `SEED_RISK_WINDOW_DAYS` | `7` | Janela de avaliação dos registos recentes, em dias. |
| `SEED_RISK_MOOD_MAX` | `2` | Média máxima de humor no cenário de humor baixo, na escala de 1 a 5. |
| `SEED_RISK_STRESS_MIN` | `4` | Média diária mínima de stress no cenário de stress persistente, na escala de 1 a 5. |
| `SEED_RISK_CONSECUTIVE_DAYS` | `3` | Mínimo de dias distintos para humor baixo ou consecutivos para stress elevado. |
| `SEED_RISK_ABSENCE_DAYS` | `14` | Mínimo de dias sem registos no cenário de ausência prolongada. |

Os limiares são parâmetros de demonstração sem validação clínica. Os recursos e contactos são fictícios e usam o número `000 000 000`. A triagem automática existente no painel administrativo pode criar novos alertas quando o painel é consultado.

### Preparação e comandos

Executar os comandos na raiz do projeto, com PostgreSQL disponível. Preparar um `.env` a partir de `.env.example`, caso ainda não exista, e configurar `DATABASE_URL` para a BD de desenvolvimento ou testes pretendida.

Instalar as dependências, aplicar as migrações pendentes e gerar os tipos do cliente Prisma.

```powershell
npm install
npx prisma migrate deploy
npx prisma generate
```

Povoar a BD com o conjunto principal. Este comando **apaga e recria os dados aplicacionais da ligação definida em `DATABASE_URL`**.

```powershell
$env:SEED_ENV = "development"
npx prisma db seed
```

Em alternativa, definir `SEED_ENV="development"` no `.env`. Em Linux/macOS, a execução equivalente é `SEED_ENV=development npx prisma db seed`.

Para reconstruir completamente uma BD de desenvolvimento, o comando seguinte elimina a estrutura e os dados e reaplica todas as migrações. O Prisma pede confirmação. Depois, gerar o cliente e executar o seed explicitamente.

```powershell
npx prisma migrate reset
npx prisma generate
$env:SEED_ENV = "development"
npx prisma db seed
```

Uma alteração às quantidades exige apenas voltar a executar `npx prisma db seed`. Uma alteração à estrutura dos modelos exige uma nova migração.

O ponto de entrada atual executa `seedDatabase`. Para executar um seeder específico criado pela equipa, passar a sua função como terceiro argumento de `executarSeed` em `prisma/seed.ts`. O exemplo usa o `seedRecursos` apresentado mais abaixo, conservando as opções lidas nesse ficheiro.

```typescript
import { seedRecursos } from "./seeders/recursos.seeder";

// Dentro de main, substituir a chamada ao executor por esta.
console.table(await executarSeed(prisma, { referencia, seed, risco }, seedRecursos));
```

Executar depois o mesmo `npx prisma db seed`. A limpeza continua a abranger todos os dados aplicacionais, mesmo quando o seeder escolhido cria apenas recursos e os administradores necessários.

### Credenciais de desenvolvimento

| Papel | Email | Palavra-passe |
| --- | --- | --- |
| Administrador | `admin@cqc.example.test` | Definida em `SEED_PASSWORD` |
| Cuidador | `cuidador@cqc.example.test` | Definida em `SEED_PASSWORD` |

Estas contas destinam-se apenas a desenvolvimento e demonstração. Os restantes utilizadores têm emails sintéticos gerados pela factory e a mesma palavra-passe de teste. O hash usa a função partilhada da aplicação, com bcrypt e custo 10.

Antes de executar o seed, definir `SEED_PASSWORD` no `.env` local (mínimo de 16 caracteres, máximo de 72 bytes UTF-8). Os testes E2E das contas semeadas usam essa mesma variável; os testes de integração e as contas temporárias geram credenciais aleatórias em cada execução. Não existe uma palavra-passe por defeito.

Definir também `JWT_SECRET` no ambiente do servidor, com pelo menos 32 bytes aleatórios. Gerar cada valor separadamente com `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` e guardá-lo apenas no `.env` ignorado pelo Git ou no gestor de segredos do ambiente. A autenticação recusa uma chave ausente ou curta.

Credenciais anteriormente publicadas devem ser substituídas em todos os ambientes que as utilizaram. Alterar `JWT_SECRET` invalida as sessões anteriores. Atualizar a palavra-passe das contas já existentes; alterar apenas `SEED_PASSWORD` não altera os hashes guardados na BD. Numa BD descartável de desenvolvimento, executar novamente o seed repõe as contas com a nova credencial, apagando os restantes dados aplicacionais.

Antes de publicar alterações, executar `gitleaks git . --log-opts=--all --redact`. A configuração `.gitleaks.toml` inclui as regras oficiais e uma regra adicional para palavras-passe e chaves JWT literais no código e nos testes. Manter os valores reais fora dos commits, incluindo exemplos e documentação.

### Segurança da execução

O ponto de entrada e o executor chamam `validarAmbienteSeed` antes da limpeza. A execução é rejeitada quando `NODE_ENV` é `production`, mesmo com `SEED_ENV=development`. Também é rejeitada quando `SEED_ENV` está ausente ou tem um valor diferente de `development` ou `test`.

Esta proteção valida as variáveis declaradas no processo. A BD de destino é escolhida por `DATABASE_URL`, pelo que essa ligação deve corresponder ao ambiente de desenvolvimento ou testes. O bloqueio transacional impede dois seeds simultâneos e o rollback protege o estado anterior em caso de falha.

### Alterar quantidades e cenários

Editar `prisma/seeders/database.seeder.ts`. As quantidades nas relações aplicam-se **a cada cuidador criado**.

```typescript
const cuidador = new UtilizadorFactory(context)
  .cuidador()
  .comPessoasCuidadas(2)
  .comRegistos(80)
  .comLembretes(3)
  .comConversas(4);

await cuidador.count(5).create();
```

Este exemplo cria cinco cuidadores, dez pessoas cuidadas, quatrocentos registos, quinze lembretes e vinte conversas. A composição atual inclui duas zonas corporais por pessoa e quatro mensagens e um exercício por conversa. Cada zona pode ter a sua observação.

Os grupos do seeder somam-se. Cada `.create()` isolado acrescenta um registo e `.count(n).create()` cria um conjunto. Também estão disponíveis `.createMany(n, atributos)` e `.create(atributos)` para fornecer atributos e IDs de relações existentes. Os campos únicos, como email ou ID, devem variar entre registos de um lote.

| Estado dos registos | Humor | Stress | Datas |
| --- | --- | --- | --- |
| Equilibrado | Aleatório entre os níveis 3 e 5 | Aleatório entre 1 e 3 | Histórico com janela recente e datas distribuídas. |
| `.humorBaixo()` | MUITO_BAIXO | Aleatório entre 1 e 3 | Histórico que pode sustentar o alerta de humor baixo. |
| `.stressElevado()` | Aleatório entre os níveis 3 e 5 | Fixo em 5 | Histórico que pode sustentar dias consecutivos de stress elevado. |
| `.ausenciaProlongada()` | Como no perfil equilibrado | Como no perfil equilibrado | Anteriores ao limiar de ausência. |

Os estados configurados numa instância devolvem uma cópia e partilham o contexto da execução. Para criar dados de um cuidador existente, fornecer `cuidadorId` no objeto de atributos. As factories verificam o papel e a propriedade das relações relevantes.

### Acrescentar uma factory e um seeder

1. Confirmar o modelo e os tipos gerados. Quando existir uma alteração ao schema, criar e rever a migração e regenerar o cliente.
2. Criar uma factory por modelo em `prisma/factories/`, herdando de `Factory<TipoDoModelo>`. Concentrar em `persist` os valores por defeito, as relações e a validação.
3. Acrescentar estados nomeados quando houver cenários distintos. Usar `clone()` nos métodos de configuração e o `context` recebido em `persist` nas factories dependentes, para partilhar a transação.
4. Criar uma função seeder em `prisma/seeders/` que chama as factories e escolhe quantidades. Registá-la na orquestração de `database.seeder.ts` ou selecioná-la no ponto de entrada.

A estrutura mínima seguinte usa o modelo de lembretes como referência. Num novo modelo, adaptar os tipos, atributos e relações na factory correspondente.

```typescript
import type { ConfiguracaoLembrete } from "../../src/generated/prisma/client";
import { validarLembrete } from "../../src/lib/lembretes";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";

/** Define lembretes de pausa com horários válidos para cuidadores. */
export class ConfiguracaoLembreteFactory extends Factory<ConfiguracaoLembrete> {
  protected async persist(
    overrides: Partial<ConfiguracaoLembrete>,
    context: FactoryContext,
  ) {
    const cuidadorId = overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    await exigirRole(context, cuidadorId, "CUIDADOR");
    const data: ConfiguracaoLembrete = {
      id: context.faker.string.uuid(),
      cuidadorId,
      descricao: "Reservar um momento para respirar",
      ativo: true,
      frequenciaDias: [1, 2, 3, 4, 5],
      horarios: ["10:30", "16:00"],
      ...overrides,
    };
    if (!validarLembrete(data)) throw new Error("Lembrete inválido.");
    return context.db.configuracaoLembrete.create({ data });
  }
}
```

Uma função seeder mínima em `prisma/seeders/recursos.seeder.ts` pode reutilizar factories existentes.

```typescript
import type { FactoryContext } from "../factories/context";
import { UtilizadorFactory } from "../factories/utilizador.factory";
import { RecursoApoioFactory } from "../factories/recurso-apoio.factory";

/**
 * Prepara recursos de demonstração e o administrador que os gere.
 * @param context - Contexto transacional recebido do executor ou do seeder principal.
 * @returns Uma promessa concluída após criar o administrador e os recursos.
 */
export async function seedRecursos(context: FactoryContext) {
  const admin = await new UtilizadorFactory(context).admin().create();
  await new RecursoApoioFactory(context).count(8).create({ adminId: admin.id });
}
```

Para integrar um seeder no conjunto principal, importá-lo em `database.seeder.ts` e chamá-lo com `context` na ordem das dependências. Ajustar as quantidades dos blocos existentes, contando também os registos associados que o novo seeder cria.

Antes de integrar, verificar o modelo, os estados, os atributos únicos, as relações e o respetivo papel ou proprietário. Confirmar a cronologia e as regras de coerência, documentar as funções públicas com TSDoc e registar o seeder na execução pretendida. As regras incluem pelo menos uma mensagem por conversa, concordância entre crise e encaminhamento, e alertas sustentados por histórico plausível.

### Problemas comuns e verificação

| Problema | Como resolver |
| --- | --- |
| A ligação falha ou as tabelas aparecem vazias no DBeaver | Confirmar que PostgreSQL está ativo e que host, porta e nome da BD coincidem com `DATABASE_URL`. No DBeaver, verificar o campo Banco de dados da ligação e abrir o schema `public`. |
| As tabelas ou os tipos do Prisma estão desatualizados | Executar `npx prisma migrate deploy` e `npx prisma generate`. Se a migração identificar dados antigos incompatíveis, corrigir os casos indicados antes de repetir. |
| A execução termina com «Seed bloqueado» | Usar `SEED_ENV=development` ou `test` na ligação adequada. Confirmar o valor de `NODE_ENV`, pois `production` bloqueia sempre o executor. |
| Uma relação falha ou o histórico não justifica o alerta | Criar as dependências primeiro ou reutilizar as relações das factories. Confirmar os IDs e papéis e produzir registos suficientes para o padrão de risco e os limiares escolhidos. |
| Surge «Já existe um seed em execução» | Aguardar o fim da outra execução. O bloqueio é libertado no commit, rollback ou encerramento da ligação. |

Usar as verificações existentes depois de alterar factories ou seeders.

```powershell
npm run typecheck
npm run lint
npm test
```

Os testes de integração usam um schema PostgreSQL temporário quando `DATABASE_URL` está definida. Verificam migrações, reprodução, rollback, concorrência e cascatas, e removem esse schema no fim.

Para verificar os percursos da aplicação, usar `npm run test:e2e` com as migrações e o seed aplicados. Os testes HTTP criam contas temporárias e atualizam um alerta de demonstração. Executar o seed novamente depois da suite para repor o conjunto inicial.

## Comandos da aplicação

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Iniciar o servidor de desenvolvimento. |
| `npm run lint` | Verificar o código com ESLint. |
| `npm run build` | Criar a versão de produção. |
| `npm start` | Iniciar a versão de produção, depois do build. |

Para testar a versão de produção localmente:

```bash
npm run build
npm start
```

## Estrutura principal

| Caminho | Conteúdo |
| --- | --- |
| `src/app/` | Páginas, layout e estilos globais. |
| `src/components/ui/` | Componentes da interface. |
| `src/lib/` | Utilitários partilhados. |
| `public/` | Ficheiros estáticos. |
| `prisma/schema.prisma` | Modelos e configuração do gerador Prisma. |
| `prisma.config.ts` | Ligação à base de dados e caminho das migrações. |
| `.env.example` | Modelo das variáveis de ambiente, sem credenciais reais. |

O `.gitignore` exclui dependências, builds, caches, logs, ficheiros de ambiente locais e o cliente Prisma gerado. O `.env.example`, o `package-lock.json`, o schema e as migrações devem ser mantidos no Git.

## Módulo de Bem-estar (frontend)

Abrir `http://localhost:3000/bem-estar` depois de `npm run dev`. A raiz redireciona para este módulo. O percurso normal usa PostgreSQL através das APIs autenticadas. O catálogo de contextos é obtido em `/api/humor/contextos`. As preferências dos períodos e o tema ficam no cliente.

O seed cobre os 120 dias anteriores à data de referência configurada. O painel normal abre no período atual. Os mocks continuam disponíveis em desenvolvimento com `?scenario=demo`, usando os dados de maio–outubro de 2026 e a semana inicial de 26 de outubro. O cenário fica ativo no separador durante a navegação. Usar `?scenario=live` para voltar ao backend.

As preferências dos períodos usam `cqc.wellbeing.preferences.v1`, aproveitando preferências locais antigas quando existirem. O tema usa `theme`. Os mocks usam `cqc.wellbeing.v1` e os cenários isolados continuam em memória. As datas são apresentadas em `Europe/Lisbon`.

### Arquitetura

- `src/features/bem-estar/`: componentes, hooks, tipos e cálculos do módulo.
- `src/lib/data/bem-estar/`: interface assíncrona, serviço, adaptador HTTP e repositório mock. O adaptador converte os contratos portugueses do backend para os tipos visuais existentes; Prisma fica no backend.
- `src/components/ui/`: componentes shadcn/ui Base UI; gráficos com Recharts 3.
- `src/components/layout/` e `src/components/data-display/`: shell e apresentação reutilizável.
- `public/assets/cqc/`: assets vetoriais exportados do Figma, usados localmente.

Início, Lume, Recursos, Lembretes e Perfil têm páginas temporárias. Autenticação e funcionalidades desses módulos ficam fora desta implementação.

### Verificação

Os ícones de interface usam Lucide; as expressões de humor e a mascote mantêm os assets do Figma. Os destaques mostram o dia mais recente em caso de empate e permitem consultar todos os resultados. Os tooltips dos gráficos mantêm a agregação do período e listam os registos que compõem cada ponto, incluindo notas.

O Histórico abre no mês atual e permite navegar ou escolher outro mês/ano. A seleção mensal é preservada ao abrir a Evolução. Para consultar os mocks de outubro de 2026, selecionar esse mês; meses sem registos apresentam estado vazio. O detalhe do gráfico usa o mesmo Tooltip no hover e no toque.

```bash
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest cobre cálculos, datas, filtros e o contrato de persistência. Playwright cobre percursos completos, erros recuperáveis, preferências, screenshots a 320/390/440/1440 px e acessibilidade com axe nos dois temas. Os resultados ficam em `test-results/`, ignorada pelo Git. O servidor existente na porta 3000 é reutilizado.

No VS Code, usar **Mobile Preview: Show** e indicar `http://localhost:3000/bem-estar`. A comparação principal usa 440 × 956 px; a barra de estado do dispositivo do Figma não é parte da aplicação web.

### Cenários de desenvolvimento

Acrescentar um dos parâmetros seguintes ao URL ao abrir/atualizar a página. Estes cenários só estão ativos com `next dev`; não existem controlos técnicos no fluxo normal.

| Parâmetro | Comportamento |
| --- | --- |
| `?scenario=empty` | Coleção vazia isolada em memória. |
| `?scenario=one` | Apenas o registo de 26 de outubro, isolado em memória. |
| `?scenario=loading` | Atraso de leitura de 2 segundos. |
| `?scenario=error-read` | A primeira leitura falha; repetir recupera. |
| `?scenario=error-save` | A primeira gravação falha, preservando o preenchimento. |
| `?scenario=error-delete` | A primeira eliminação falha, preservando o registo. |
| `?scenario=error-preferences` | A primeira gravação de preferências falha. |

Nos cenários de falha de gravação/eliminação, uma repetição bem-sucedida altera a coleção local, como no fluxo normal. Dados inválidos ou de versão desconhecida nunca são substituídos silenciosamente.
