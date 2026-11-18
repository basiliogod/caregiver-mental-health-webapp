import {
  ActionLink,
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { ThemeToggle } from "./theme-toggle";
export function PlaceholderPage({
  title,
  profile = false,
}: {
  title: string;
  profile?: boolean;
}) {
  return (
    <div className="form-container page-stack">
      <PageHeader title={title} />
      <Panel>
        <h2>Este espaço está a ser preparado</h2>
        <p className="quiet">
          Em breve poderás encontrar aqui mais formas de apoio.
        </p>
        {profile && (
          <div className="row">
            <span>Tema claro / escuro</span>
            <ThemeToggle />
          </div>
        )}
        <ActionLink href="/bem-estar">Voltar ao Bem-estar</ActionLink>
        {profile && <LogoutButton />}
      </Panel>
    </div>
  );
}
