import React, { useState, useMemo } from 'react';
import { ArrowLeft, Grid, Users, Trophy } from 'lucide-react';
import { formatearMoneda } from '../utils/formatters';
import PestanaGrilla from './PestanaGrilla';
import PestanaParticipantes from './PestanaParticipantes';
import PestanaFlyerYSorteo from './PestanaFlyerYSorteo';

export default function EspacioTrabajoSorteo({
  sorteo,
  organizadorId,
  isDemo,
  esCarolina,
  tabActiva,
  setTabActiva,
  onVolver,
  onCambiarEstado,
  onCambiarPlantillaFlyer,
  onAsignarNumeros,
  onCambiarEstadoPago,
  onLiberarNumero,
  onGuardarGanadores,
  onReiniciarResultados,
  onSubirComprobante,
  mostrarToast,
}) {
  // Modo especial: "Agregando más números a [Participante]"
  const [agregandoAParticipanteId, setAgregandoAParticipanteId] = useState(null);

  const participanteObjetivo = useMemo(
    () => sorteo.participantes.find((p) => p.id === agregandoAParticipanteId) || null,
    [sorteo.participantes, agregandoAParticipanteId]
  );

  // Cálculos financieros en tiempo real
  const stats = useMemo(() => {
    const total = sorteo.numeroFin - sorteo.numeroInicio + 1;
    const pagados = sorteo.numerosAsignados.filter((n) => n.estadoPago === 'PAGADO').length;
    const reservados = sorteo.numerosAsignados.filter(
      (n) => n.estadoPago === 'RESERVADO'
    ).length;
    const libres = total - pagados - reservados;
    return {
      total,
      pagados,
      reservados,
      libres,
      recaudado: pagados * sorteo.precioNumero,
      porCobrar: reservados * sorteo.precioNumero,
    };
  }, [sorteo]);

  const iniciarModoAgregar = (participanteId) => {
    setAgregandoAParticipanteId(participanteId);
    setTabActiva('GRILLA');
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Header Fijo */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={onVolver}
                className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-slate-600 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                  {sorteo.titulo}
                </h1>
                <p className="text-xs text-slate-500">
                  {formatearMoneda(sorteo.precioNumero)} c/u · {sorteo.estado}
                </p>
              </div>
            </div>

            <button
              onClick={() => onCambiarEstado(sorteo)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition ${
                sorteo.estado === 'ACTIVO'
                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {sorteo.estado}
            </button>
          </div>

          {/* KPIs Financieros */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-emerald-700">
                Recaudado
              </span>
              <span className="text-sm sm:text-base font-extrabold text-emerald-900">
                {formatearMoneda(stats.recaudado)}
              </span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-amber-700">
                Por Cobrar
              </span>
              <span className="text-sm sm:text-base font-extrabold text-amber-900">
                {formatearMoneda(stats.porCobrar)}
              </span>
            </div>
            <div className="bg-slate-100 border border-slate-200 rounded-xl px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-slate-600">Libres</span>
              <span className="text-sm sm:text-base font-extrabold text-slate-900">
                {stats.libres}{' '}
                <span className="text-xs font-medium text-slate-500">/ {stats.total}</span>
              </span>
            </div>
          </div>

          {/* Navegación de 3 Pestañas */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl mt-3">
            {[
              { id: 'GRILLA', label: 'Grilla', icon: Grid },
              { id: 'PARTICIPANTES', label: 'Participantes', icon: Users },
              { id: 'FLYER_SORTEO', label: 'Flyer y Sorteo', icon: Trophy },
            ].map((tab) => {
              const Icon = tab.icon;
              const activa = tabActiva === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTabActiva(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activa
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Contenido de la Pestaña */}
      <main className="max-w-5xl mx-auto px-4 pt-4">
        {tabActiva === 'GRILLA' && (
          <PestanaGrilla
            sorteo={sorteo}
            onAsignarNumeros={onAsignarNumeros}
            onCambiarEstadoPago={onCambiarEstadoPago}
            onLiberarNumero={onLiberarNumero}
            mostrarToast={mostrarToast}
            participanteObjetivo={participanteObjetivo}
            onCancelarModoAgregar={() => setAgregandoAParticipanteId(null)}
            onIniciarModoAgregar={iniciarModoAgregar}
          />
        )}
        {tabActiva === 'PARTICIPANTES' && (
          <PestanaParticipantes
            sorteo={sorteo}
            onCambiarEstadoPago={onCambiarEstadoPago}
            onIniciarModoAgregar={iniciarModoAgregar}
          />
        )}
        {tabActiva === 'FLYER_SORTEO' && (
          <PestanaFlyerYSorteo
            sorteo={sorteo}
            organizadorId={organizadorId}
            isDemo={isDemo}
            esCarolina={esCarolina}
            onCambiarPlantillaFlyer={onCambiarPlantillaFlyer}
            onGuardarGanadores={onGuardarGanadores}
            onReiniciarResultados={onReiniciarResultados}
            onSubirComprobante={onSubirComprobante}
            mostrarToast={mostrarToast}
          />
        )}
      </main>
    </div>
  );
}
