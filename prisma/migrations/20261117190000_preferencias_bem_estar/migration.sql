CREATE TABLE "preferencias_bem_estar" (
  "cuidadorId" TEXT NOT NULL,
  "periodos" TEXT[] NOT NULL,
  CONSTRAINT "preferencias_bem_estar_pkey" PRIMARY KEY ("cuidadorId"),
  CONSTRAINT "preferencias_bem_estar_tres_periodos" CHECK (cardinality("periodos") = 3),
  CONSTRAINT "preferencias_bem_estar_cuidadorId_fkey" FOREIGN KEY ("cuidadorId") REFERENCES "utilizadores"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
