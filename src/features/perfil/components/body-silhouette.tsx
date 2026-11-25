"use client";
import type { KeyboardEvent } from "react";
import type { Zona } from "../pessoa";

/**
 * Silhueta do corpo em vista frontal (posição anatómica: palmas para a
 * frente). Quatro zonas tocáveis — cabeça e pescoço, braços (com as mãos),
 * tronco e pernas — desenhadas num viewBox próprio, para escalar sem perda
 * nos três tamanhos dos ecrãs. As cores vêm dos tokens do design system.
 */
const LARGURA = 362;
const ALTURA = 610;
/** Eixo de simetria: o braço da direita é o da esquerda espelhado. */
const ESPELHO = `translate(${LARGURA + 1} 0) scale(-1 1)`;

const CABECA =
  "M133.5 99 L161.5 85 C162 80 162 76 161.5 72 C158 66 156 60 156 54 " +
  "C150 53 147 46 147 38 C147 32 149 30 151 30 C149 14 163 5 181.5 5 " +
  "C200 5 214 14 212 30 C214 30 216 32 216 38 C216 46 213 53 207 54 " +
  "C207 60 205 66 201.5 72 C201 76 201 80 201.5 85 L229.5 99 Z";

const TRONCO =
  "M118 107 L245 107 C241 135 237 160 236.5 180 C236 200 230 205 231.5 225 " +
  "C233 245 238 260 243.5 299 L119.5 299 C125 260 130 245 131.5 225 " +
  "C133 205 127 200 126.5 180 C126 160 122 135 118 107 Z";

/** Braço do lado esquerdo do ecrã, do ombro à mão (com o polegar para fora). */
const BRACO =
  "M110 107 C98 110 88 125 85 145 C83 160 81 172 76 185 C70 200 64 210 60 222 " +
  "C54 240 48 265 40 290 C33 295 28 300 22 305 C15 311 8 317 4 320 " +
  "C3 322 6 323 9 321 C13 318 17 315 21 314 C18 325 13 338 11 347 " +
  "C10 352 14 353 16 349 C18 342 21 335 24 330 C22 340 19 349 19 353 " +
  "C19 357 23 357 25 352 C27 345 29 338 31 333 C30 342 29 349 30 353 " +
  "C31 356 35 355 36 351 C38 344 39 338 41 334 C41 340 41 346 42 349 " +
  "C43 352 46 351 47 348 C49 338 51 325 53 312 C54 305 55 300 57 296 " +
  "C68 280 80 265 88 250 C95 237 98 222 104 210 C110 200 116 190 116.5 175 " +
  "C117 150 114 125 110 107 Z";

const PERNAS =
  "M117.5 308.5 L245.5 308.5 C246 330 244.5 360 239.5 400 C236 420 233 430 233 440 " +
  "C233 455 236 465 235.5 475 C234 495 228 520 221.5 560 C221 567 223 572 223 575 " +
  "C228 583 238 590 238 595 C238 600 228 605 218 605 C212 605 206 603 205.5 602.5 " +
  "C201 598 198 590 199.5 580 C201 565 200 550 200.5 540 C199 520 196 500 196.5 485 " +
  "C197 470 198 460 198 450 C195 430 191 420 190.5 410 C188 380 184 350 181.5 330 " +
  "C179 350 175 380 172.5 410 C172 420 168 430 165 450 C165 460 166 470 166.5 485 " +
  "C167 500 164 520 162.5 540 C163 550 162 565 163.5 580 C165 590 162 598 157.5 602.5 " +
  "C157 603 151 605 145 605 C135 605 125 600 125 595 C125 590 135 583 140 575 " +
  "C140 572 142 567 141.5 560 C135 520 129 495 127.5 475 C127 465 130 455 130 440 " +
  "C130 430 127 420 123.5 400 C118.5 360 117 330 117.5 308.5 Z";

interface Forma {
  zona: Zona;
  /** Nome acessível; vista frontal, por isso o braço à esquerda do ecrã é o direito. */
  nome: string;
  d: string;
  transform?: string;
}

const FORMAS: readonly Forma[] = [
  { zona: "Cabeça e pescoço", nome: "Cabeça e pescoço", d: CABECA },
  { zona: "Braços", nome: "Braço direito", d: BRACO },
  { zona: "Braços", nome: "Braço esquerdo", d: BRACO, transform: ESPELHO },
  { zona: "Tronco", nome: "Tronco", d: TRONCO },
  { zona: "Pernas", nome: "Pernas", d: PERNAS },
];

const ROTULOS: readonly { texto: string; x: number; y: number; centro?: boolean }[] = [
  { texto: "Cabeça e pescoço", x: 224, y: 44 },
  { texto: "Tronco", x: 181.5, y: 208, centro: true },
  { texto: "Braços", x: 292, y: 156 },
  { texto: "Pernas", x: 252, y: 452 },
];

type Estado = "selecionada" | "registada" | undefined;

export function BodySilhouette({
  tamanho,
  selecionada,
  registadas = [],
  onEscolher,
}: {
  /**
   * A silhueta cresce para ocupar o espaço livre do ecrã, entre um mínimo e
   * um máximo por tamanho (os três ecrãs do protótipo: escolher uma zona,
   * zonas registadas e editor de uma zona).
   */
  tamanho: "grande" | "medio" | "pequeno";
  selecionada?: Zona | null;
  registadas?: readonly string[];
  /** Sem esta função a silhueta é só ilustrativa (não interativa). */
  onEscolher?: (zona: Zona) => void;
}) {
  const estado = (zona: Zona): Estado =>
    zona === selecionada
      ? "selecionada"
      : registadas.includes(zona)
        ? "registada"
        : undefined;

  const interacao = (forma: Forma) => {
    if (!onEscolher) return { "aria-hidden": true as const };
    const escolher = () => onEscolher(forma.zona);
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": `${forma.nome === forma.zona ? forma.zona : `${forma.nome} (${forma.zona})`}${
        registadas.includes(forma.zona) ? ", com problemas registados" : ""
      }`,
      "aria-pressed": forma.zona === selecionada,
      onClick: escolher,
      onKeyDown: (event: KeyboardEvent<SVGPathElement>) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        escolher();
      },
    };
  };

  return (
    <div className="pessoa-silhueta" data-tamanho={tamanho}>
    <svg
      className="silhueta"
      viewBox={`0 0 ${LARGURA} ${ALTURA}`}
      role={onEscolher ? "group" : "img"}
      aria-label={
        onEscolher
          ? "Silhueta do corpo: escolhe uma zona"
          : `Silhueta do corpo${selecionada ? `, zona selecionada: ${selecionada}` : ""}`
      }
    >
      {FORMAS.map((forma) => (
        <path
          key={forma.nome}
          className="silhueta-zona"
          data-estado={estado(forma.zona)}
          d={forma.d}
          transform={forma.transform}
          {...interacao(forma)}
        />
      ))}
      {ROTULOS.map((rotulo) => (
        <text
          key={rotulo.texto}
          className="silhueta-rotulo"
          x={rotulo.x}
          y={rotulo.y}
          textAnchor={rotulo.centro ? "middle" : "start"}
          aria-hidden="true"
        >
          {rotulo.texto}
        </text>
      ))}
    </svg>
    </div>
  );
}
