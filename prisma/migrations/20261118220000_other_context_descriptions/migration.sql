ALTER TYPE "ContextoHumor" ADD VALUE 'OUTRO_POSITIVO';

ALTER TABLE "registos_humor"
ADD COLUMN "outroContextoPositivo" TEXT,
ADD COLUMN "outroContextoNegativo" TEXT;
