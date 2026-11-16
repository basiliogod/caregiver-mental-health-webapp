BEGIN;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM registos_humor WHERE mood NOT BETWEEN 1 AND 5 OR stress NOT BETWEEN 1 AND 5) THEN
    RAISE EXCEPTION 'Existem valores de humor/stress fora de 1 a 5. Corrigir antes de migrar.';
  END IF;
  IF EXISTS (SELECT 1 FROM exercicios_alivio WHERE "conversaId" IS NULL) THEN
    RAISE EXCEPTION 'Existem exercícios sem conversa. Resolver a associação antes de migrar.';
  END IF;
  IF EXISTS (SELECT 1 FROM registos_humor, unnest("contextIds") contexto WHERE contexto NOT IN ('fatigue','sleep','tasks','worry','support','time','health','overload','loneliness','other')) THEN
    RAISE EXCEPTION 'Existem contextos desconhecidos. Mapear antes de migrar.';
  END IF;
END $$;

CREATE TYPE "NivelHumor" AS ENUM ('MUITO_BAIXO','BAIXO','NEUTRO','BOM','MUITO_BOM');
CREATE TYPE "ContextoHumor" AS ENUM ('CANSACO','FALTA_SONO','ACUMULACAO_TAREFAS','PREOCUPACAO','FALTA_APOIO','FALTA_TEMPO','SAUDE_PESSOA_CUIDADA','SOBRECARGA','SOLIDAO','OUTRO');

ALTER TABLE registos_humor RENAME COLUMN "recordedAt" TO "dataHora";
ALTER TABLE registos_humor RENAME COLUMN mood TO nivel;
ALTER TABLE registos_humor RENAME COLUMN stress TO "nivelStress";
ALTER TABLE registos_humor RENAME COLUMN note TO "notasOpcionais";
ALTER TABLE registos_humor ALTER COLUMN nivel TYPE "NivelHumor" USING
  (CASE nivel WHEN 1 THEN 'MUITO_BAIXO' WHEN 2 THEN 'BAIXO' WHEN 3 THEN 'NEUTRO' WHEN 4 THEN 'BOM' WHEN 5 THEN 'MUITO_BOM' END)::"NivelHumor";
ALTER TABLE registos_humor ALTER COLUMN "notasOpcionais" DROP NOT NULL;
ALTER TABLE registos_humor ALTER COLUMN "notasOpcionais" DROP DEFAULT;
UPDATE registos_humor SET "notasOpcionais" = NULL WHERE btrim("notasOpcionais") = '';
ALTER TABLE registos_humor ADD CONSTRAINT registos_humor_stress_check CHECK ("nivelStress" BETWEEN 1 AND 5);
ALTER TABLE registos_humor ADD COLUMN "tagsContexto" "ContextoHumor"[] DEFAULT ARRAY[]::"ContextoHumor"[];
UPDATE registos_humor r SET "tagsContexto" = ARRAY(
  SELECT DISTINCT (CASE contexto
    WHEN 'fatigue' THEN 'CANSACO' WHEN 'sleep' THEN 'FALTA_SONO' WHEN 'tasks' THEN 'ACUMULACAO_TAREFAS'
    WHEN 'worry' THEN 'PREOCUPACAO' WHEN 'support' THEN 'FALTA_APOIO' WHEN 'time' THEN 'FALTA_TEMPO'
    WHEN 'health' THEN 'SAUDE_PESSOA_CUIDADA' WHEN 'overload' THEN 'SOBRECARGA' WHEN 'loneliness' THEN 'SOLIDAO' WHEN 'other' THEN 'OUTRO'
  END)::"ContextoHumor" FROM unnest(r."contextIds") contexto
);
ALTER TABLE registos_humor DROP COLUMN "contextIds";

ALTER TABLE utilizadores ALTER COLUMN "consentimentoAnonimizacao" DROP NOT NULL;
ALTER TABLE utilizadores ALTER COLUMN "consentimentoAnonimizacao" DROP DEFAULT;
UPDATE utilizadores SET "consentimentoAnonimizacao" = NULL WHERE role = 'ADMINISTRADOR';
ALTER TABLE utilizadores DROP COLUMN "temaEscuro", DROP COLUMN "preferenciasPeriodos";

DROP INDEX "configuracoes_lembrete_cuidadorId_key";
ALTER TABLE configuracoes_lembrete ADD COLUMN descricao TEXT NOT NULL DEFAULT 'Pausa de 2 minutos';
ALTER TABLE configuracoes_lembrete ALTER COLUMN descricao DROP DEFAULT;
ALTER TABLE configuracoes_lembrete ADD COLUMN horarios TEXT[];
UPDATE configuracoes_lembrete SET horarios = ARRAY(SELECT DISTINCT btrim(h) FROM unnest(string_to_array(horario, ',')) h WHERE btrim(h) <> '' ORDER BY btrim(h));
ALTER TABLE configuracoes_lembrete DROP COLUMN horario;

CREATE TABLE problemas_fisicos (
  id TEXT PRIMARY KEY,
  zona TEXT NOT NULL,
  observacao TEXT,
  "pessoaCuidadaId" TEXT NOT NULL REFERENCES pessoas_cuidadas(id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "problemas_fisicos_pessoaCuidadaId_zona_key" ON problemas_fisicos("pessoaCuidadaId", zona);
INSERT INTO problemas_fisicos (id, zona, "pessoaCuidadaId")
SELECT md5(p.id || ':' || btrim(zona)), btrim(zona), p.id FROM pessoas_cuidadas p, unnest(p."zonasCorpoAfetadas") zona
WHERE btrim(zona) <> '' GROUP BY p.id, btrim(zona);
ALTER TABLE pessoas_cuidadas DROP COLUMN "zonasCorpoAfetadas";

ALTER TABLE exercicios_alivio DROP CONSTRAINT "exercicios_alivio_conversaId_fkey";
ALTER TABLE exercicios_alivio ALTER COLUMN "conversaId" SET NOT NULL;
ALTER TABLE exercicios_alivio ADD CONSTRAINT "exercicios_alivio_conversaId_fkey" FOREIGN KEY ("conversaId") REFERENCES conversas(id) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE alertas_risco_cuidador ADD COLUMN "contactadoEm" TIMESTAMP(3);
ALTER TABLE recursos_apoio ADD COLUMN horario TEXT;

COMMIT;
