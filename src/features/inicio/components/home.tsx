import Form from "next/form";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import type { MensagensInicio } from "../mensagens";

/** Atalhos do assistente: cada cartão leva a um dos módulos da aplicação. */
function Sugestao({
  texto,
  href,
  acao,
  principal = false,
}: {
  texto: string;
  href: string;
  acao: string;
  principal?: boolean;
}) {
  return (
    <li className="inicio-card inicio-sugestao">
      <div className="inicio-mensagem">
        <Asset name="imgMascoteVetorial1" />
        <p>{texto}</p>
      </div>
      <Link
        href={href}
        className={`cta cta-login ${principal ? "" : "cta-outline"}`}
      >
        {acao}
      </Link>
    </li>
  );
}

/** M1_Início: boas-vindas do Lume e sugestões para o dia. */
export function Home({ mensagens }: { mensagens: MensagensInicio }) {
  return (
    <div className="form-container inicio-stack">
      <h1 className="sr-only">Início</h1>
      <section
        className="inicio-card inicio-boas-vindas"
        aria-label="Conversar com o Lume"
      >
        <div className="inicio-mensagem">
          <Asset name="imgMascoteVetorial1" />
          <p className="inicio-balao">{mensagens.saudacao}</p>
        </div>
        {/* Sem JavaScript continua a funcionar: é um GET para /lume. */}
        <Form action="/lume" className="inicio-fala">
          <label htmlFor="inicio-mensagem" className="sr-only">
            Mensagem para o Lume
          </label>
          <input
            id="inicio-mensagem"
            name="mensagem"
            type="text"
            required
            maxLength={1000}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="Escreva ao Lume…"
          />
          <button type="submit" aria-label="Enviar ao Lume">
            <span aria-hidden="true">↑</span>
          </button>
        </Form>
      </section>
      <ul className="inicio-sugestoes" aria-label="Sugestões do Lume">
        <Sugestao
          texto={mensagens.registo}
          href="/bem-estar/registar"
          acao="Registar como me sinto"
          principal
        />
        <Sugestao
          texto={mensagens.pausa}
          href="/lume/micropausa"
          acao="Começar pausa"
        />
        <Sugestao
          texto="Vamos ver como tens estado esta semana?"
          href="/bem-estar"
          acao="Ver o meu painel"
        />
        <Sugestao
          texto="Posso mostrar-te serviços e associações que te podem ajudar."
          href="/recursos"
          acao="Ver recursos de apoio"
        />
        <Sugestao
          texto="Conta-me de quem cuidas: com esse perfil, consigo ajustar melhor as minhas sugestões."
          href="/perfil/pessoas/nova"
          acao="Criar perfil da pessoa cuidada"
        />
      </ul>
    </div>
  );
}
