/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { useGestorServices } from "../../../../graph/graphContext";
import type { solicitud } from "../../../../models/solicitudCambio";
import { useDebouncedValue } from "../../../Common/debounce";
import { buildRequestServerFilter } from "../utils/requestFilters";

export function useRequestSearches() {
  const { solicitud } = useGestorServices();

  const [request, setRequest] = React.useState<solicitud[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [estado, setEstado] = React.useState("Pendiente");
  const [pageSize, setPageSize] = React.useState(10);
  const [pageIndex, setPageIndex] = React.useState(1);
  const [nextLink, setNextLink] = React.useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 250);

  // Evita que una respuesta vieja pise a una más reciente al cambiar filtros rápido.
  const requestSeq = React.useRef(0);

  const loadFirstPage = React.useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);

    try {
      const { items, nextLink: n } = await solicitud.getPage(
        buildRequestServerFilter(estado, debouncedSearch, pageSize)
      );
      if (seq !== requestSeq.current) return;
      setRequest(items);
      setNextLink(n);
      setPageIndex(1);
    } catch (e: any) {
      if (seq !== requestSeq.current) return;
      setError(e?.message ?? "Error cargando solicitudes");
      setRequest([]);
      setNextLink(null);
      setPageIndex(1);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [solicitud, estado, debouncedSearch, pageSize]);

  React.useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const nextPage = React.useCallback(async () => {
    if (!nextLink) return;

    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);

    try {
      const { items, nextLink: n } = await solicitud.getByNextLink(nextLink);
      if (seq !== requestSeq.current) return;
      setRequest(items);
      setNextLink(n);
      setPageIndex((i) => i + 1);
    } catch (e: any) {
      if (seq !== requestSeq.current) return;
      setError(e?.message ?? "Error cargando más solicitudes");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [solicitud, nextLink]);

  const reloadAll = React.useCallback(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  return {
    request,
    loading,
    error,
    search,
    setSearch,
    estado,
    setEstado,
    pageSize,
    setPageSize,
    pageIndex,
    hasNext: !!nextLink,
    nextPage,
    reloadAll,
    loadFirstPage,
  };
}
