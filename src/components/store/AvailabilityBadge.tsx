import { AVAILABILITY_LABELS, type AvailabilityStatus } from "@/lib/constants";

export function AvailabilityBadge({
  availability,
  exactStock,
  unit,
}: {
  availability: AvailabilityStatus;
  exactStock?: number | null;
  unit?: string;
}) {
  const tone =
    availability === "in_stock"
      ? "bg-emerald-100 text-emerald-900 border-emerald-200"
      : availability === "low_stock"
      ? "bg-amber-100 text-amber-900 border-amber-200"
      : "bg-red-100 text-red-900 border-red-200";

  const dot =
    availability === "in_stock"
      ? "bg-emerald-600"
      : availability === "low_stock"
      ? "bg-amber-600"
      : "bg-red-600";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span>{AVAILABILITY_LABELS[availability]}</span>
      {exactStock !== null && exactStock !== undefined && availability !== "out_of_stock" ? (
        <span className="opacity-80">
          ({exactStock}
          {unit ? ` ${unit}` : ""})
        </span>
      ) : null}
    </span>
  );
}
