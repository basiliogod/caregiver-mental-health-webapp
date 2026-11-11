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

   O ficheiro `prisma7.config.ts` carrega o `.env` através de `dotenv/config`. Manter `DATABASE_URL` no servidor, sem o prefixo `NEXT_PUBLIC_`.

4. Iniciar a aplicação:

   ```bash
   npm run dev
   ```

   Abrir <http://localhost:3000>.

O schema Prisma ainda não tem modelos e não existem migrações nem seed configurados. A página inicial atual pode ser executada sem ligação à base de dados. Seguir os passos seguintes quando forem adicionados os modelos.

## Prisma

A configuração tem o nome `prisma7.config.ts`, por isso indicar `--config prisma7.config.ts` nos comandos. O schema está em `prisma/schema.prisma` e o cliente é gerado em `src/generated/prisma/`.

Validar o schema:

```bash
npx prisma validate --config prisma7.config.ts
```

Formatar o schema:

```bash
npx prisma format --config prisma7.config.ts
```

Depois de adicionar os primeiros modelos, criar e aplicar a primeira migração numa base de dados de desenvolvimento e gerar o cliente:

```bash
npx prisma migrate dev --name init --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

Nas alterações seguintes, substituir `init` por um nome descritivo, como `adicionar_cuidadores`. O comando `migrate dev` precisa de uma base de dados auxiliar (shadow database); na configuração atual, o utilizador PostgreSQL deve poder criar bases de dados.

Para regenerar apenas o cliente, por exemplo depois de obter alterações ao schema:

```bash
npx prisma generate --config prisma7.config.ts
```

No Prisma 7, executar a geração explicitamente depois das migrações. A geração do cliente não requer uma ligação ativa à base de dados.

Consultar os dados no Prisma Studio:

```bash
npx prisma studio --config prisma7.config.ts
```

Aplicar migrações existentes noutro ambiente, incluindo produção:

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

Versionar a pasta `prisma/migrations/` quando for criada. O cliente gerado fica fora do Git e deve ser regenerado em cada instalação/build que o utilize.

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
| `prisma7.config.ts` | Ligação à base de dados e caminho das migrações. |
| `.env.example` | Modelo das variáveis de ambiente, sem credenciais reais. |

O `.gitignore` exclui dependências, builds, caches, logs, ficheiros de ambiente locais e o cliente Prisma gerado. O `.env.example`, o `package-lock.json`, o schema e as migrações devem ser mantidos no Git.

## Módulo de Bem-estar (frontend)

Abrir `http://localhost:3000/bem-estar` depois de `npm run dev`. A raiz redireciona para este módulo. O registo em três passos, histórico, pesquisa/filtros, eliminação, evolução, detalhe diário, padrões e preferências funcionam sem API ou base de dados.

Os dados demonstrativos cobrem maio–outubro de 2026. O painel começa na semana de 26 de outubro a 1 de novembro de 2026; novos registos usam a data real. Todos os indicadores são calculados a partir dos registos, por isso podem diferir dos agregados ilustrativos do Figma. A apresentação usa português de Portugal e o fuso Europe/Lisbon.

Registos e preferências ficam neste browser, na chave `cqc.wellbeing.v1`. A preferência de tema usa a chave `theme`. Não são enviados para um servidor. A aplicação usa o tema do sistema até haver uma escolha manual. Para voltar aos mocks iniciais em desenvolvimento, remover apenas `cqc.wellbeing.v1` no armazenamento local das ferramentas do browser e atualizar a página.

### Arquitetura

- `src/features/bem-estar/`: componentes, hooks, tipos e cálculos do módulo.
- `src/lib/data/bem-estar/`: interface assíncrona, serviço e repositório mock. Um futuro repositório HTTP substitui o adaptador sem alterar os componentes de apresentação; Prisma fica no backend.
- `src/components/ui/`: componentes shadcn/ui Base UI; gráficos com Recharts 3.
- `src/components/layout/` e `src/components/data-display/`: shell e apresentação reutilizável.
- `public/assets/cqc/`: assets vetoriais exportados do Figma, usados localmente.
- `docs-ai/`: contexto local organizado e ignorado pelo Git.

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
