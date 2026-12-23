import React from "react";
import "../AproveModal/UpdateRequest.css";
import "../../Contratos/Contratos.css";
import type { solicitud } from "../../../../../models/solicitudCambio";
import { DDMMYYYY } from "../../../../../utils/Date";
import { useRequestSearches } from "../../../../../Funcionalidades/GD/UpdateRequest/hooks/useRequestSearches";
import { useRequestDetailsSearches } from "../../../../../Funcionalidades/GD/UpdateRequestDetails/hooks/useRequestDetailsSearches";
import SolicitudesDetails from "../AproveModal/UpdateRequest";
import type { CommonRegister } from "../../../../../models/Commons";
import { getRegistroReal } from "../../../../../Funcionalidades/Common/allTablesSearches";
import { useGestorServices, } from "../../../../../graph/graphContext";

function getEstadoClass(estado: string) {
  const normalized = estado.toLowerCase();
  if (normalized === "aprobada") return "sa-chip sa-chip--success";
  if (normalized === "rechazada") return "sa-chip sa-chip--danger";
  return "sa-chip sa-chip--warning";
}

export default function SolicitudesAprobacion() {
  const [selectedRequest, setSelectedRequest] = React.useState<solicitud | null>(null)
  const [showDetails, setShowDetails] = React.useState<boolean>(false)
  const [registrosMap, setRegistrosMap] = React.useState<Record<string, CommonRegister>>({});
  const gestor = useGestorServices()

  const requestController = useRequestSearches()
  const requestDetailsController = useRequestDetailsSearches()
  const loading = requestController.loading || requestDetailsController.loading
  const solicitudes = requestController.request

  // Solo se resuelve el registro real de las solicitudes de la página actual.
  React.useEffect(() => {
    let cancelled = false;

    const loadRegistros = async () => {
      const nuevos: Record<string, CommonRegister> = {};

      for (const s of solicitudes) {
        if (!s.Id) continue;

        const reg = await getRegistroReal(s, gestor);
        if (reg) {
          nuevos[String(s.Id)] = reg;
        }
      }
      if (!cancelled) setRegistrosMap(nuevos);
    };

    setRegistrosMap({});
    if (solicitudes.length > 0) {
      loadRegistros();
    }

    return () => { cancelled = true; };
  }, [gestor, solicitudes]);

  return (
    <div className="sa-page">
      <div className="sa-header">
        <div>
          <h1 className="sa-title">Solicitudes de actualización</h1>
          <p className="sa-subtitle">
            Revise, apruebe o rechace las solicitudes pendientes.
          </p>
        </div>
      </div>

      <div className="sa-toolbar">
        <input className="sa-input" type="text" placeholder="Buscar por proceso, registro o solicitante" value={requestController.search} onChange={(e) => requestController.setSearch(e.target.value)}/>

        <select className="sa-select" value={requestController.estado} onChange={(e) => requestController.setEstado(e.target.value)}>
          <option value="Pendiente">Pendiente</option>
          <option value="Aprobada">Aprobada</option>
          <option value="Rechazada">Rechazada</option>
          <option value="Todos">Todos</option>
        </select>
      </div>

      <div className="sa-card">
        <div className="sa-tableWrap">
          <table className="sa-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Proceso</th>
                <th>Registro</th>
                <th>Solicitante</th>
                <th>Fecha</th>
                <th>Aprobador</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="sa-empty">
                    Cargando solicitudes...
                  </td>
                </tr>
              ) : requestController.error ? (
                <tr>
                  <td colSpan={7} className="sa-empty" style={{ color: "#b91c1c" }}>
                    {requestController.error}
                  </td>
                </tr>
              ) : solicitudes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sa-empty">
                    No hay solicitudes para mostrar.
                  </td>
                </tr>
              ) : (
                solicitudes.map((solicitud) => (
                  <tr key={solicitud.Id}>
                    <td>
                      <span className={getEstadoClass(solicitud.Estado)}>
                        {solicitud.Estado}
                      </span>
                    </td>
                    <td>{solicitud.Title}</td>
                    <td>{registrosMap[String(solicitud.Id)]?.Cedula}</td>
                    <td>{solicitud.NombreSolicitante}</td>
                    <td>{DDMMYYYY(solicitud.fechaSolicitud)}</td>
                    <td>{solicitud.Aprobador || "No ha sido aprobado aun"}</td>
                    <td>
                      <button className="sa-btn sa-btn--ghost" onClick={() => {setSelectedRequest(solicitud); setShowDetails(true)}}>
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación servidor: Anterior = volver a primera página, Siguiente = nextLink */}
        {solicitudes.length > 0 && (
          <div className="paginacion">
            <button onClick={requestController.reloadAll} disabled={loading || requestController.pageIndex <= 1}>
              Anterior
            </button>

            <span>Página {requestController.pageIndex}</span>

            <button onClick={requestController.nextPage} disabled={loading || !requestController.hasNext}>
              Siguiente
            </button>

            <label htmlFor="page-size" style={{ marginLeft: 12, marginRight: 8 }}>
              Registros por página:
            </label>

            <select id="page-size" value={requestController.pageSize} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => requestController.setPageSize(parseInt(e.target.value, 10))} disabled={loading}>
              {[10, 15, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showDetails && selectedRequest && (
        <SolicitudesDetails
          selectedSolicitud={selectedRequest}
          onCloseDetail={() => {setShowDetails(false); setSelectedRequest(null); requestController.loadFirstPage()} }
        />
      )}
    </div>
  );
}