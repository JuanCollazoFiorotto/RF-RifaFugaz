import React from 'react';
import { Plus, Copy, RefreshCw, Trash2, Ticket, LogOut, AlertTriangle } from 'lucide-react';
import { formatearMoneda } from '../utils/formatters';

export default function VistaHome({
  sorteos,
  userEmail,
  isDemo,
  onAbrirSorteo,
  onAbrirModalCrear,
  onClonar,
  onPedirEliminar,
  onCambiarEstado,
  onCerrarSesion,
  cargandoSorteos,
}) {
  const haySorteoActivo = sorteos.some((s) => s.estado === 'ACTIVO');
  const bloqueoNuevoDemo = isDemo && haySorteoActivo;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-none">
                RifaFugaz
              </h1>
              {userEmail && (
                <span className="text-[11px] font-medium text-slate-400">{userEmail}</span>
              )}
            </div>
          </div>
          <p className="text-slate-500 text-sm mt-2">
            Gestioná tus sorteos, cobros, flyers y resultados desde el celular o la PC.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onAbrirModalCrear}
            disabled={bloqueoNuevoDemo}
            title={
              bloqueoNuevoDemo
                ? 'En Modo Prueba podés tener máximo 1 sorteo activo a la vez'
                : 'Crear un nuevo sorteo'
            }
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] text-white font-semibold px-5 py-3 rounded-xl shadow-sm transition cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            Nuevo Sorteo
          </button>

          <button
            onClick={onCerrarSesion}
            title="Cerrar sesión"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>

      {bloqueoNuevoDemo && (
        <div className="mb-6 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Ya tenés 1 sorteo activo. En Modo Prueba podés tener máximo 1 sorteo activo de hasta 50
            números (finalizá o eliminá el actual para crear otro).
          </span>
        </div>
      )}

      {/* Lista de Sorteos */}
      {cargandoSorteos ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200 p-5 h-52 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-5 w-20 bg-slate-200 rounded-full" />
                <div className="h-6 w-2/3 bg-slate-200 rounded" />
                <div className="h-3 w-1/2 bg-slate-100 rounded" />
              </div>
              <div className="h-10 w-full bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : sorteos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-800">Todavía no tenés sorteos</h3>
          <p className="text-slate-500 text-sm mt-1 mb-5">
            Creá tu primera rifa en segundos y empezá a anotar números.
          </p>
          <button
            onClick={onAbrirModalCrear}
            className="inline-flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-emerald-700 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crear mi primer sorteo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sorteos.map((s) => {
            const total = s.numeroFin - s.numeroInicio + 1;
            const pagados = s.numerosAsignados.filter((n) => n.estadoPago === 'PAGADO').length;
            const reservados = s.numerosAsignados.filter(
              (n) => n.estadoPago === 'RESERVADO'
            ).length;
            const porcentaje = Math.round(((pagados + reservados) / total) * 100);
            const recaudado = pagados * s.precioNumero;

            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                        s.estado === 'ACTIVO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {s.estado}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {formatearMoneda(s.precioNumero)} / núm.
                    </span>
                  </div>

                  <h2
                    onClick={() => onAbrirSorteo(s.id)}
                    className="text-lg font-bold text-slate-900 hover:text-emerald-600 cursor-pointer transition"
                  >
                    {s.titulo}
                  </h2>

                  {s.descripcion && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.descripcion}</p>
                  )}

                  <p className="text-xs text-slate-500 mt-1">
                    Grilla {s.numeroInicio} al {s.numeroFin} · {s.premios.length} premio(s)
                  </p>

                  {/* Barra de progreso */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-slate-600">
                        {pagados} pagos · {reservados} reservados
                      </span>
                      <span className="text-emerald-700 font-bold">
                        {formatearMoneda(recaudado)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all"
                        style={{ width: `${(pagados / total) * 100}%` }}
                      />
                      <div
                        className="bg-amber-400 h-full transition-all"
                        style={{ width: `${(reservados / total) * 100}%` }}
                      />
                    </div>
                    <div className="text-right text-[11px] text-slate-400 mt-1">
                      {porcentaje}% ocupado
                    </div>
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => onAbrirSorteo(s.id)}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2.5 px-4 rounded-xl transition cursor-pointer"
                  >
                    Abrir Grilla
                  </button>
                  {!isDemo && (
                    <button
                      onClick={() => onClonar(s)}
                      title="Duplicar sorteo"
                      className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => onCambiarEstado(s)}
                    title="Cambiar estado Activo / Finalizado"
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onPedirEliminar(s)}
                    title="Eliminar sorteo"
                    className="p-2.5 rounded-xl border border-red-100 text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
