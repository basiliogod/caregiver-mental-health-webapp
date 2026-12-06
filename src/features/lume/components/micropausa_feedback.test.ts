import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MicropausaFeedback } from "./micropausa_feedback";

describe("MicropausaFeedback: opções de avaliação", () => {
  const html = renderToStaticMarkup(createElement(MicropausaFeedback, {}));

  it("mantém os três rótulos e subtítulos", () => {
    for (const texto of ["Melhor", "Sinto algum alívio", "Igual", "Sinto-me da mesma forma", "Pior", "Sinto-me menos bem"]) {
      expect(html).toContain(texto);
    }
  });

  it("usa as figuras de humor da app, decorativas", () => {
    for (const nome of ["imgMoodIconGood", "imgMoodIconNeutral", "imgMoodIconSad"]) {
      expect(html).toMatch(new RegExp(`<img[^>]*src="/assets/cqc/${nome}\.svg"[^>]*aria-hidden="true"`));
    }
  });

  it("não usa emojis", () => {
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
