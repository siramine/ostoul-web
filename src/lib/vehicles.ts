/** Shared vehicle labeling helpers. */

export function vehicleDisplayName(v: {
  plate?: string;
  model?: string;
  id?: string;
}): string {
  const plate = (v.plate || '').trim();
  const model = (v.model || '').trim();
  if (model && plate) return `${model} (${plate})`;
  if (plate) return plate;
  if (model) return model;
  return v.id || '—';
}
