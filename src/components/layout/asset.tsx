/* Figma exports retain their intrinsic SVG geometry. */
export function Asset({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Local SVG exports retain their intrinsic geometry.
    <img
      className={`asset ${className}`}
      src={`/assets/cqc/${name}.svg`}
      alt=""
      aria-hidden="true"
    />
  );
}
