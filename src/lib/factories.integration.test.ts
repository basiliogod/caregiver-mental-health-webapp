import "dotenv/config";
import { readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { executarSeed, validarAmbienteSeed } from "../../prisma/seeders/runner";
import { criarContexto } from "../../prisma/factories/context";
import { UtilizadorFactory } from "../../prisma/factories/utilizador.factory";
import { ConversaFactory } from "../../prisma/factories/conversa.factory";
import { ConfiguracaoLembreteFactory } from "../../prisma/factories/configuracao-lembrete.factory";
import { verifyPassword } from "@/lib/password";

describe
  .skipIf(!process.env.DATABASE_URL)
  .sequential("migrações e factories PostgreSQL", () => {
    const schema = `cqc_test_${randomUUID().replaceAll("-", "")}`;
    const sql = new Client({ connectionString: process.env.DATABASE_URL });
    const prisma = new PrismaClient({
      adapter: new PrismaPg(
        { connectionString: process.env.DATABASE_URL },
        { schema },
      ),
    });
    const previousEnv = process.env.SEED_ENV;
    const previousPassword = process.env.SEED_PASSWORD;
    const password = randomBytes(32).toString("base64url");

    beforeAll(async () => {
      process.env.SEED_ENV = "test";
      process.env.SEED_PASSWORD = password;
      await sql.connect();
      await sql.query(`CREATE SCHEMA "${schema}"`);
      await sql.query(`SET search_path TO "${schema}"`);
      await sql.query(
        await readFile(
          "prisma/migrations/20261112120428_init/migration.sql",
          "utf8",
        ),
      );
      await sql.query(
        await readFile(
          "prisma/migrations/20261113164839_unique_username/migration.sql",
          "utf8",
        ),
      );
      await sql.query(
        `INSERT INTO utilizadores (id,email,"passwordHash",username) VALUES ('legacy','legacy@example.test','hash','legacy')`,
      );
      await sql.query(
        `INSERT INTO registos_humor (id,mood,stress,"contextIds",note,"cuidadorId") VALUES ('legacy',2,4,ARRAY['fatigue','sleep'],'','legacy')`,
      );
      await sql.query(
        `INSERT INTO pessoas_cuidadas (id,nome,idade,sexo,"zonasCorpoAfetadas","observacoesFisicas","cuidadorId") VALUES ('legacy','Pessoa',70,'OUTRO',ARRAY['Braços','Pernas'],'Observação geral','legacy')`,
      );
      await sql.query(
        `INSERT INTO configuracoes_lembrete (id,ativo,"frequenciaDias",horario,"cuidadorId") VALUES ('legacy',true,ARRAY[1,3,5],'10:30, 16:00','legacy')`,
      );
      await sql.query(
        await readFile(
          "prisma/migrations/20261116120000_factories_domain/migration.sql",
          "utf8",
        ),
      );
    }, 30_000);

    afterAll(async () => {
      await prisma.$disconnect();
      await sql.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await sql.end();
      if (previousEnv === undefined) delete process.env.SEED_ENV;
      else process.env.SEED_ENV = previousEnv;
      if (previousPassword === undefined) delete process.env.SEED_PASSWORD;
      else process.env.SEED_PASSWORD = previousPassword;
    });

    async function snapshot() {
      const users = await prisma.utilizador.findMany({
        orderBy: { id: "asc" },
        omit: { passwordHash: true },
      });
      return JSON.stringify({
        users,
        pessoas: await prisma.pessoaCuidada.findMany({
          orderBy: { id: "asc" },
        }),
        problemas: await prisma.problemaFisico.findMany({
          orderBy: { id: "asc" },
        }),
        registos: await prisma.registoHumor.findMany({
          orderBy: { id: "asc" },
        }),
        lembretes: await prisma.configuracaoLembrete.findMany({
          orderBy: { id: "asc" },
        }),
        conversas: await prisma.conversa.findMany({ orderBy: { id: "asc" } }),
        mensagens: await prisma.mensagem.findMany({ orderBy: { id: "asc" } }),
        exercicios: await prisma.exercicioAlivio.findMany({
          orderBy: { id: "asc" },
        }),
        recursos: await prisma.recursoApoio.findMany({
          orderBy: { id: "asc" },
        }),
        alertas: await prisma.alertaRiscoCuidador.findMany({
          orderBy: { id: "asc" },
        }),
      });
    }

    it("preserva dados antigos ao converter enums, horários e zonas", async () => {
      const registo = await prisma.registoHumor.findUniqueOrThrow({
        where: { id: "legacy" },
      });
      expect(registo.nivel).toBe("BAIXO");
      expect(registo.tagsContexto.sort()).toEqual(["CANSACO", "FALTA_SONO"]);
      expect(registo.notasOpcionais).toBeNull();
      const lembrete = await prisma.configuracaoLembrete.findUniqueOrThrow({
        where: { id: "legacy" },
      });
      expect(lembrete.horarios).toEqual(["10:30", "16:00"]);
      const pessoa = await prisma.pessoaCuidada.findUniqueOrThrow({
        where: { id: "legacy" },
        include: { problemasFisicos: true },
      });
      expect(pessoa.problemasFisicos).toHaveLength(2);
      expect(pessoa.observacoesFisicas).toBe("Observação geral");
    });

    it.each([
      {
        caso: "humor inválido",
        fixture: `INSERT INTO registos_humor (id,mood,stress,"cuidadorId") VALUES ('bad',0,3,'legacy')`,
        erro: "fora de 1 a 5",
      },
      {
        caso: "contexto desconhecido",
        fixture: `INSERT INTO registos_humor (id,mood,stress,"contextIds","cuidadorId") VALUES ('bad',3,3,ARRAY['desconhecido'],'legacy')`,
        erro: "contextos desconhecidos",
      },
      {
        caso: "exercício sem conversa",
        fixture: `INSERT INTO exercicios_alivio (id,titulo,instrucoes) VALUES ('bad','Pausa','Respirar')`,
        erro: "exercícios sem conversa",
      },
    ])(
      "interrompe a migração e preserva o schema anterior com $caso",
      async ({ fixture, erro }) => {
        const guardSchema = `cqc_guard_${randomUUID().replaceAll("-", "")}`;
        const guard = new Client({
          connectionString: process.env.DATABASE_URL,
        });
        await guard.connect();
        try {
          await guard.query(`CREATE SCHEMA "${guardSchema}"`);
          await guard.query(`SET search_path TO "${guardSchema}"`);
          await guard.query(
            await readFile(
              "prisma/migrations/20261112120428_init/migration.sql",
              "utf8",
            ),
          );
          await guard.query(
            `INSERT INTO utilizadores (id,email,"passwordHash") VALUES ('legacy','legacy@example.test','hash')`,
          );
          await guard.query(fixture);
          await expect(
            guard.query(
              await readFile(
                "prisma/migrations/20261116120000_factories_domain/migration.sql",
                "utf8",
              ),
            ),
          ).rejects.toThrow(erro);
          await guard.query("ROLLBACK");
          const columns = await guard.query(
            "SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'registos_humor'",
            [guardSchema],
          );
          expect(columns.rows.map((r) => r.column_name)).toContain(
            "recordedAt",
          );
          expect(
            (
              await guard.query(
                "SELECT count(*)::int AS total FROM utilizadores",
              )
            ).rows[0].total,
          ).toBe(1);
        } finally {
          await guard.query("ROLLBACK");
          await guard.query(`DROP SCHEMA IF EXISTS "${guardSchema}" CASCADE`);
          await guard.end();
        }
      },
    );

    it("repete o seed com dados de domínio idênticos e password válida", async () => {
      const counts = await executarSeed(prisma);
      expect(counts).toMatchObject({
        utilizadores: 14,
        registosHumor: 801,
        lembretes: 30,
        conversas: 40,
        alertas: 6,
      });
      const first = await snapshot();
      await executarSeed(prisma);
      expect(await snapshot()).toBe(first);
      const admin = await prisma.utilizador.findUniqueOrThrow({
        where: { email: "admin@cqc.example.test" },
      });
      expect(await verifyPassword(password, admin.passwordHash)).toBe(
        true,
      );
      expect(admin.username).toBeNull();
      expect(admin.consentimentoAnonimizacao).toBeNull();
    }, 120_000);

    it("repõe todos os dados quando o seed falha depois da limpeza", async () => {
      const before = await snapshot();
      await expect(
        executarSeed(prisma, {}, async () => {
          throw new Error("falha simulada");
        }),
      ).rejects.toThrow("falha simulada");
      expect(await snapshot()).toBe(before);
    }, 30_000);

    it("rejeita relações entre cuidadores e roles incompatíveis sem criar órfãos", async () => {
      const context = await criarContexto(prisma, { seed: 42 });
      const admin = await prisma.utilizador.findFirstOrThrow({
        where: { role: "ADMINISTRADOR" },
      });
      await expect(
        new ConfiguracaoLembreteFactory(context).create({
          cuidadorId: admin.id,
        }),
      ).rejects.toThrow("CUIDADOR");
      const pessoa = await prisma.pessoaCuidada.findFirstOrThrow();
      const outro = await prisma.utilizador.findFirstOrThrow({
        where: { role: "CUIDADOR", id: { not: pessoa.cuidadorId } },
      });
      const before = await prisma.conversa.count();
      await expect(
        new ConversaFactory(context).create({
          cuidadorId: outro.id,
          pessoaCuidadaId: pessoa.id,
        }),
      ).rejects.toThrow("outro cuidador");
      expect(await prisma.conversa.count()).toBe(before);
      const userCount = await prisma.utilizador.count();
      await expect(
        new UtilizadorFactory(context)
          .comPessoasCuidadas(1)
          .comConversas(-1)
          .create(),
      ).rejects.toThrow();
      expect(await prisma.utilizador.count()).toBe(userCount);
    });

    it("elimina todo o grafo do cuidador por cascata", async () => {
      const user = await prisma.utilizador.findUniqueOrThrow({
        where: { email: "cuidador@cqc.example.test" },
      });
      const pessoas = await prisma.pessoaCuidada.findMany({
        where: { cuidadorId: user.id },
      });
      const conversas = await prisma.conversa.findMany({
        where: { cuidadorId: user.id },
      });
      await prisma.utilizador.delete({ where: { id: user.id } });
      expect(
        await prisma.registoHumor.count({ where: { cuidadorId: user.id } }),
      ).toBe(0);
      expect(
        await prisma.configuracaoLembrete.count({
          where: { cuidadorId: user.id },
        }),
      ).toBe(0);
      expect(
        await prisma.problemaFisico.count({
          where: { pessoaCuidadaId: { in: pessoas.map((p) => p.id) } },
        }),
      ).toBe(0);
      expect(
        await prisma.mensagem.count({
          where: { conversaId: { in: conversas.map((c) => c.id) } },
        }),
      ).toBe(0);
      expect(
        await prisma.exercicioAlivio.count({
          where: { conversaId: { in: conversas.map((c) => c.id) } },
        }),
      ).toBe(0);
    });

    it("bloqueia produção e dois seeds concorrentes", async () => {
      expect(() =>
        validarAmbienteSeed({
          NODE_ENV: "production",
          SEED_ENV: "development",
        }),
      ).toThrow("bloqueado");
      expect(() => validarAmbienteSeed({})).toThrow("bloqueado");
      await prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT pg_try_advisory_xact_lock(20261116, 1) AS acquired`;
          await expect(executarSeed(prisma)).rejects.toThrow(
            "Já existe um seed",
          );
        },
        { timeout: 30_000 },
      );
    });
  });
