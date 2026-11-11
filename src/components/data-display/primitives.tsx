import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/layout/back-button";
export function PageHeader({
  title,
  description,
  actions,
  backHref,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  backHref?: string;
}) {
  return (
    <div className="page-heading">
      {backHref && <BackButton href={backHref} />}
      <div className="row">
        <h1>{title}</h1>
        {actions}
      </div>
      {description && <p>{description}</p>}
    </div>
  );
}
export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <Card className={`panel ${className}`}>{children}</Card>;
}
export function StatCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string | number;
  description?: string;
}) {
  return (
    <Panel className="stat">
      <strong className="stat-value">{value}</strong>
      <span className="stat-label">{title}</span>
      {description && <span className="caption">{description}</span>}
    </Panel>
  );
}
type DataStateProps =
  | { state: "loading" }
  | { state: "empty"; title: string; description: string; children?: ReactNode }
  | {
      state: "error";
      title?: string;
      description: string;
      onRetry?: () => void;
    };
export function DataState(props: DataStateProps) {
  if (props.state === "loading")
    return (
      <div className="page-stack" role="status" aria-label="A carregar">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
        <span className="sr-only">A carregar os teus registos…</span>
      </div>
    );
  return (
    <Panel>
      <h2>
        {props.state === "error"
          ? (props.title ?? "Não foi possível carregar")
          : props.title}
      </h2>
      <p className="quiet" role={props.state === "error" ? "alert" : undefined}>
        {props.description}
      </p>
      {props.state === "error"
        ? props.onRetry && (
            <Button onClick={props.onRetry}>Tentar novamente</Button>
          )
        : props.children}
    </Panel>
  );
}
export function ActionLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link href={href} className={`action-link ${secondary ? "secondary" : ""}`}>
      {children}
    </Link>
  );
}
