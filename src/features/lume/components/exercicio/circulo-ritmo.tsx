interface CirculoRitmoProps {
  /** Escala do círculo interior (ver calcularFaseRitmo). */
  escala: number;
  rotulo: string;
  tempo: string;
  legenda: string;
  /** Versão mais pequena, para painéis em telemóvel. */
  compacto?: boolean;
}

/** O guia visual de respiração: um círculo que enche e esvazia ao ritmo do exercício. */
export function CirculoRitmo({
  escala,
  rotulo,
  tempo,
  legenda,
  compacto = false,
}: CirculoRitmoProps) {
  return (
    <div
      className={`flex items-center justify-center py-4 ${
        compacto ? "min-h-56" : "min-h-72"
      }`}
    >
      <div
        className={`flex items-center justify-center rounded-full
                    border border-[#477C98]/20 bg-[#B5D3E0]/20 ${
                      compacto ? "h-52 w-52" : "h-64 w-64"
                    }`}
      >
        <div
          className={`flex flex-col items-center justify-center
                      rounded-full border-4 border-[#477C98]/50
                      bg-[#B5D3E0] text-[#304B5A] shadow-lg
                      transition-transform duration-1000 ease-linear
                      motion-reduce:transition-none ${
                        compacto ? "h-40 w-40" : "h-52 w-52"
                      }`}
          style={{ transform: `scale(${escala})` }}
        >
          <span className="px-3 text-center text-sm font-semibold">
            {rotulo}
          </span>

          <span className="mt-3 text-4xl font-bold tabular-nums">{tempo}</span>

          <span className="mt-2 text-xs font-medium">{legenda}</span>
        </div>
      </div>
    </div>
  );
}
