-- AlterEnum
ALTER TYPE "CategoriaMemoria" ADD VALUE 'ASSUNTO_EM_ABERTO';

-- AlterTable
ALTER TABLE "conversas" ADD COLUMN     "resumo" TEXT,
ADD COLUMN     "resumoAte" INTEGER NOT NULL DEFAULT 0;
