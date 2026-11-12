-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUIDADOR', 'ADMINISTRADOR');

-- CreateEnum
CREATE TYPE "TipoRemetente" AS ENUM ('UTILIZADOR', 'ASSISTENTE', 'SISTEMA');

-- CreateEnum
CREATE TYPE "CategoriaRecurso" AS ENUM ('APOIO_PSICOLOGICO', 'ASSOCIACAO_CUIDADORES', 'SERVICO_SOCIAL', 'LINHA_EMERGENCIA');

-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('FEMININO', 'MASCULINO', 'OUTRO');

-- CreateEnum
CREATE TYPE "ImpactoAlivio" AS ENUM ('MELHOR', 'IGUAL', 'PIOR');

-- CreateEnum
CREATE TYPE "EstadoAcompanhamento" AS ENUM ('PENDENTE', 'CONTACTADO', 'EM_ACOMPANHAMENTO', 'RESOLVIDO');

-- CreateTable
CREATE TABLE "utilizadores" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'CUIDADOR',
    "temaEscuro" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "username" TEXT,
    "consentimentoAnonimizacao" BOOLEAN NOT NULL DEFAULT false,
    "preferenciasPeriodos" TEXT[] DEFAULT ARRAY['week', 'month', 'quarter']::TEXT[],

    CONSTRAINT "utilizadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registos_humor" (
    "id" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mood" INTEGER NOT NULL,
    "stress" INTEGER NOT NULL,
    "contextIds" TEXT[],
    "note" TEXT NOT NULL DEFAULT '',
    "cuidadorId" TEXT NOT NULL,

    CONSTRAINT "registos_humor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pessoas_cuidadas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "idade" INTEGER NOT NULL,
    "sexo" "Sexo" NOT NULL,
    "doencas" TEXT[],
    "zonasCorpoAfetadas" TEXT[],
    "observacoesFisicas" TEXT,
    "cuidadorId" TEXT NOT NULL,

    CONSTRAINT "pessoas_cuidadas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alertas_risco_cuidador" (
    "id" TEXT NOT NULL,
    "dataDetecao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivoAlerta" TEXT NOT NULL,
    "estado" "EstadoAcompanhamento" NOT NULL DEFAULT 'PENDENTE',
    "notaInterna" TEXT,
    "cuidadorId" TEXT NOT NULL,
    "adminId" TEXT,

    CONSTRAINT "alertas_risco_cuidador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversas" (
    "id" TEXT NOT NULL,
    "dataInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "contemAlertaCrise" BOOLEAN NOT NULL DEFAULT false,
    "cuidadorId" TEXT NOT NULL,
    "pessoaCuidadaId" TEXT,

    CONSTRAINT "conversas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mensagens" (
    "id" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "dataHoraMensagem" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remetente" "TipoRemetente" NOT NULL,
    "acionaEncaminhamento" BOOLEAN NOT NULL DEFAULT false,
    "conversaId" TEXT NOT NULL,
    "recursoEncaminhadoId" TEXT,

    CONSTRAINT "mensagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recursos_apoio" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" "CategoriaRecurso" NOT NULL,
    "contactoTelefonico" TEXT NOT NULL,
    "localizacao" TEXT,
    "descricao" TEXT NOT NULL,
    "gratuito" BOOLEAN NOT NULL DEFAULT true,
    "adminId" TEXT,

    CONSTRAINT "recursos_apoio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuracoes_lembrete" (
    "id" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "frequenciaDias" INTEGER[],
    "horario" TEXT NOT NULL,
    "cuidadorId" TEXT NOT NULL,

    CONSTRAINT "configuracoes_lembrete_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercicios_alivio" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "duracaoMinutos" INTEGER NOT NULL DEFAULT 2,
    "instrucoes" TEXT NOT NULL,
    "avaliacaoFinal" "ImpactoAlivio",
    "conversaId" TEXT,

    CONSTRAINT "exercicios_alivio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "utilizadores_email_key" ON "utilizadores"("email");

-- CreateIndex
CREATE UNIQUE INDEX "configuracoes_lembrete_cuidadorId_key" ON "configuracoes_lembrete"("cuidadorId");

-- AddForeignKey
ALTER TABLE "registos_humor" ADD CONSTRAINT "registos_humor_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pessoas_cuidadas" ADD CONSTRAINT "pessoas_cuidadas_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertas_risco_cuidador" ADD CONSTRAINT "alertas_risco_cuidador_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertas_risco_cuidador" ADD CONSTRAINT "alertas_risco_cuidador_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "utilizadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversas" ADD CONSTRAINT "conversas_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversas" ADD CONSTRAINT "conversas_pessoaCuidadaId_fkey" FOREIGN KEY ("pessoaCuidadaId") REFERENCES "pessoas_cuidadas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensagens" ADD CONSTRAINT "mensagens_conversaId_fkey" FOREIGN KEY ("conversaId") REFERENCES "conversas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensagens" ADD CONSTRAINT "mensagens_recursoEncaminhadoId_fkey" FOREIGN KEY ("recursoEncaminhadoId") REFERENCES "recursos_apoio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recursos_apoio" ADD CONSTRAINT "recursos_apoio_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "utilizadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "configuracoes_lembrete" ADD CONSTRAINT "configuracoes_lembrete_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercicios_alivio" ADD CONSTRAINT "exercicios_alivio_conversaId_fkey" FOREIGN KEY ("conversaId") REFERENCES "conversas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
