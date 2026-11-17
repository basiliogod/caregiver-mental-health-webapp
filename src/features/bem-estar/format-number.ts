export const number = (value: number | null) =>
  value === null
    ? "—"
    : value.toLocaleString("pt-PT", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
