-- CreateEnum
CREATE TYPE "CategoriaMemoria" AS ENUM ('PREFERENCIA', 'RECUSA', 'ESTRATEGIA_UTIL', 'ESTRATEGIA_NAO_UTIL', 'FACTO_PRATICO');

-- CreateEnum
CREATE TYPE "OrigemMemoria" AS ENUM ('EXTRAIDA', 'EDITADA');

-- CreateTable
CREATE TABLE "preferencias_memoria" (
    "cuidadorId" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT false,
    "versaoInformacao" INTEGER NOT NULL DEFAULT 1,
    "ativadaEm" TIMESTAMP(3),

    CONSTRAINT "preferencias_memoria_pkey" PRIMARY KEY ("cuidadorId")
);

-- CreateTable
CREATE TABLE "memorias_lume" (
    "id" TEXT NOT NULL,
    "categoria" "CategoriaMemoria" NOT NULL,
    "texto" TEXT NOT NULL,
    "origem" "OrigemMemoria" NOT NULL DEFAULT 'EXTRAIDA',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "cuidadorId" TEXT NOT NULL,
    "pessoaCuidadaId" TEXT,
    "conversaOrigemId" TEXT,
    "mensagemOrigemId" TEXT,

    CONSTRAINT "memorias_lume_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "memorias_lume_cuidadorId_idx" ON "memorias_lume"("cuidadorId");

-- AddForeignKey
ALTER TABLE "preferencias_memoria" ADD CONSTRAINT "preferencias_memoria_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memorias_lume" ADD CONSTRAINT "memorias_lume_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memorias_lume" ADD CONSTRAINT "memorias_lume_pessoaCuidadaId_fkey" FOREIGN KEY ("pessoaCuidadaId") REFERENCES "pessoas_cuidadas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memorias_lume" ADD CONSTRAINT "memorias_lume_conversaOrigemId_fkey" FOREIGN KEY ("conversaOrigemId") REFERENCES "conversas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memorias_lume" ADD CONSTRAINT "memorias_lume_mensagemOrigemId_fkey" FOREIGN KEY ("mensagemOrigemId") REFERENCES "mensagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;
