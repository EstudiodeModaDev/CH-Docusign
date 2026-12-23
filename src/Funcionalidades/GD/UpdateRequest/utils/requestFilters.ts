import type { GetAllOpts } from "../../../../models/Commons";
import { esc } from "../../../../utils/text";

// Filtro OData para la lista "Actualizacion - Solicitud Cambio", resuelto en servidor.
export function buildRequestServerFilter(estado: string, search: string, top: number): GetAllOpts {
  const filters: string[] = [];

  if (estado && estado !== "Todos") {
    filters.push(`fields/Estado eq '${esc(estado)}'`);
  }

  const q = search.trim();
  if (q) {
    const s = esc(q);
    filters.push(
      `(startswith(fields/Title, '${s}') or ` +
      `startswith(fields/IdRegistro, '${s}') or ` +
      `startswith(fields/NombreSolicitante, '${s}'))`
    );
  }

  return {
    filter: filters.length ? filters.join(" and ") : undefined,
    orderby: "fields/Created desc",
    top,
  };
}
