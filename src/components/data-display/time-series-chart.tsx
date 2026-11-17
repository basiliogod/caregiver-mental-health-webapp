"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { CartesianGrid, Dot, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { number } from "@/features/bem-estar/format-number";
import type { ChartPoint } from "@/features/bem-estar/types";
export interface ChartSeries {
  key: "mood" | "stress";
  label: string;
  color: string;
  dashed?: boolean;
}
interface PointDetailsProps {
  point: ChartPoint;
  series: readonly ChartSeries[];
  href: string;
  children?: ReactNode;
  onClose?: () => void;
}
function PointDetails({
  point,
  series,
  href,
  children,
  onClose,
}: PointDetailsProps) {
  return (
    <div
      className="point-details"
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a"))
          onClose?.();
      }}
    >
      <div className="row">
        <strong className="text-sm">{point.fullLabel}</strong>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar detalhe do ponto"
            onClick={onClose}
          >
            <X className="ui-icon" aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="two-col">
        {series.map((item) => (
          <div key={item.key} className="quiet">
            <span>{item.label} médio</span>
            <strong className="block">{number(point[item.key])}/5</strong>
          </div>
        ))}
      </div>
      <p className="caption">
        {point.count} {point.count === 1 ? "registo" : "registos"}
      </p>
      {children}
      <Link className="link-text" href={href}>
        Ver {point.range.from === point.range.to ? "dia" : "registos"}
        <ChevronRight className="ui-icon" aria-hidden="true" />
      </Link>
    </div>
  );
}
export function TimeSeriesChart({
  points,
  series,
  onPointSelect,
  renderPointDetails,
}: {
  points: ChartPoint[];
  series: readonly ChartSeries[];
  onPointSelect: (point: ChartPoint) => string;
  renderPointDetails?: (point: ChartPoint) => ReactNode;
}) {
  const [selected, setSelected] = useState<ChartPoint | null>(null),
    [open, setOpen] = useState(false);
  const [tooltipPortal, setTooltipPortal] = useState<HTMLDivElement | null>(
    null,
  );
  const [pointer, setPointer] = useState({ x: 0, y: 0, below: true });
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest(".chart-tooltip") &&
        !event.target.closest("[data-slot=chart]")
      )
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const config = Object.fromEntries(
    series.map((item) => [item.key, { label: item.label, color: item.color }]),
  ) satisfies ChartConfig;
  function details(point: ChartPoint, close?: () => void) {
    return (
      <PointDetails
        point={point}
        series={series}
        href={onPointSelect(point)}
        onClose={close}
      >
        {renderPointDetails?.(point)}
      </PointDetails>
    );
  }
  return (
    <>
      <div className="chart-legend">
        {series.map((item) => (
          <span key={item.key}>
            <span className="series-dot" style={{ background: item.color }} />
            {item.label}
            {item.dashed && <span className="sr-only"> (linha tracejada)</span>}
          </span>
        ))}
      </div>
      <div className="chart-stage">
        <div
          className="chart-scroll"
          tabIndex={0}
          role="region"
          aria-label="Gráfico de evolução emocional; desloca horizontalmente para ver todo o período"
        >
          <ChartContainer
            config={config}
            className="chart-frame"
            style={{ "--chart-point-count": points.length } as CSSProperties}
            onPointerDown={(event) => {
              pointerStart.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerCancel={() => {
              pointerStart.current = null;
            }}
            onPointerUp={(event) => {
              const start = pointerStart.current;
              pointerStart.current = null;
              if (
                !start ||
                Math.hypot(event.clientX - start.x, event.clientY - start.y) >
                  10
              )
                return;
              if (
                !(event.target instanceof Element) ||
                !event.target.closest(".recharts-surface")
              )
                return;
              const markers = Array.from(
                event.currentTarget.querySelectorAll<SVGCircleElement>(
                  "[data-point-index]",
                ),
              );
              const closest = markers
                .map((marker) => {
                  const bounds = marker.getBoundingClientRect();
                  return {
                    index: Number(marker.dataset.pointIndex),
                    distance: Math.abs(
                      event.clientX - bounds.x - bounds.width / 2,
                    ),
                  };
                })
                .sort((a, b) => a.distance - b.distance)[0];
              const targetSize = Number.parseFloat(
                getComputedStyle(event.currentTarget).getPropertyValue(
                  "--size-touch-target",
                ),
              );
              if (
                closest &&
                closest.distance <= targetSize / 2 &&
                points[closest.index]?.count
              ) {
                setPointer({
                  x: event.clientX,
                  y: event.clientY,
                  below: event.clientY < window.innerHeight / 2,
                });
                setSelected(points[closest.index]);
                // Let the browser finish the tap's synthetic click before mounting
                // links in the popup underneath the pointer.
                window.setTimeout(() => setOpen(true), 0);
              }
            }}
            onPointerMove={(event) => {
              if (event.pointerType === "mouse" && !open && !event.buttons)
                setPointer({
                  x: event.clientX,
                  y: event.clientY,
                  below: event.clientY < window.innerHeight / 2,
                });
            }}
          >
            <LineChart
              accessibilityLayer
              data={points}
              margin={{ top: 20, right: 8, left: -24, bottom: 4 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.6}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                minTickGap={14}
              />
              <YAxis
                domain={[1, 5]}
                ticks={[1, 2, 3, 4, 5]}
                tick={{ fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <ChartTooltip
                portal={tooltipPortal}
                position={{ x: 0, y: 0 }}
                trigger="hover"
                active={open ? true : undefined}
                wrapperStyle={{
                  pointerEvents: "auto",
                  zIndex: 40,
                  position: "fixed",
                  transform: "none",
                  left: "clamp(var(--spacing-page-small), calc(var(--tooltip-pointer-x) - var(--tooltip-effective-width) / 2), calc(100vw - var(--tooltip-effective-width) - var(--spacing-page-small)))",
                  top: pointer.below
                    ? "calc(var(--tooltip-pointer-y) + var(--spacing-page-small))"
                    : "auto",
                  bottom: pointer.below
                    ? "auto"
                    : "calc(100dvh - var(--tooltip-pointer-y) + var(--spacing-page-small))",
                }}
                content={({ active, payload }) => {
                  const raw: unknown = payload?.[0]?.payload;
                  const key =
                    typeof raw === "object" && raw !== null && "key" in raw
                      ? raw.key
                      : undefined;
                  const point = open
                    ? selected
                    : points.find((item) => item.key === key);
                  return active && point?.count ? (
                    <div
                      role={open ? "dialog" : "tooltip"}
                      aria-label={
                        open ? "Detalhe do ponto selecionado" : "Dados do ponto"
                      }
                      className="chart-tooltip"
                    >
                      {details(point, open ? () => setOpen(false) : undefined)}
                    </div>
                  ) : null;
                }}
              />
              {series.map((item) => (
                <Line
                  key={item.key}
                  type="linear"
                  dataKey={item.key}
                  stroke={item.color}
                  strokeWidth={2.5}
                  strokeDasharray={item.dashed ? "5 3" : undefined}
                  dot={(props) => (
                    <Dot
                      className="recharts-line-dot"
                      data-point-index={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={3}
                      fill="var(--card)"
                      stroke={item.color}
                      strokeWidth={2}
                    />
                  )}
                  activeDot={(props) => (
                    <Dot
                      data-point-index={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={5}
                      fill="var(--card)"
                      stroke={item.color}
                      strokeWidth={2}
                    />
                  )}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ChartContainer>
        </div>
        <div
          ref={setTooltipPortal}
          className="chart-tooltip-portal"
          style={
            {
              "--tooltip-pointer-x": `${pointer.x}px`,
              "--tooltip-pointer-y": `${pointer.y}px`,
              "--tooltip-available-height": pointer.below
                ? "calc(100dvh - var(--tooltip-pointer-y) - 2 * var(--spacing-page-small))"
                : "calc(var(--tooltip-pointer-y) - 2 * var(--spacing-page-small))",
            } as CSSProperties
          }
        />
      </div>
      <p className="caption">
        Passa o rato ou toca num ponto para consultar os registos.
      </p>
      <details>
        <summary className="link-text cursor-pointer">
          Consultar dados do gráfico
        </summary>
        <div className="chart-table">
          <table>
            <caption className="sr-only">
              Valores médios por intervalo, escala 1 a 5
            </caption>
            <thead>
              <tr>
                <th scope="col">Período</th>
                {series.map((item) => (
                  <th key={item.key} scope="col">
                    {item.label}
                  </th>
                ))}
                <th scope="col">Registos</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.key}>
                  <th scope="row">
                    {point.count ? (
                      <Link className="link-text" href={onPointSelect(point)}>
                        {point.label}
                      </Link>
                    ) : (
                      point.label
                    )}
                  </th>
                  {series.map((item) => (
                    <td key={item.key}>{number(point[item.key])}</td>
                  ))}
                  <td>{point.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
