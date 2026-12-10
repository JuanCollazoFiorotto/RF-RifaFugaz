import React, { useState, useMemo } from 'react';
import {
  ChevronUp,
  ChevronDown,
  X,
  Check,
  Clock,
  UserPlus,
  Trash2,
  Loader2,
  Phone,
} from 'lucide-react';
import { formatearMoneda, formatearNumero } from '../utils/formatters';

export default function PestanaGrilla({
  sorteo,
  onAsignarNumeros,
  onCambiarEstadoPago,
  onLiberarNumero,
  mostrarToast,
  participanteObjetivo,
  onCancelarModoAgregar,
  onIniciarModoAgregar,
}) {
  const [seleccionados, setSeleccionados] = useState([]);
  const [modalAsignarAbierto, setModalAsignarAbierto] = useState(false);
  const [numeroInspeccionado, setNumeroInspeccionado] = useState(null);
  const [procesandoAccion, setProcesandoAccion] = useState(false);

  // Carga rápida por texto
  const [cargaRapidaAbierta, setCargaRapidaAbierta] = useState(false);
  const [textoRapido, setTextoRapido] = useState('');

  // Map O(1) para consultar números asignados
  const mapaAsignados = useMemo(() => {
    const map = new Map();
    sorteo.numerosAsignados.forEach((n) => map.set(n.numero, n));
    return map;
  }, [sorteo.numerosAsignados]);

  const mapaParticipantes = useMemo(() => {
    const map = new Map();
    sorteo.participantes.forEach((p) => map.set(p.id, p));
    return map;
  }, [sorteo.participantes]);

  // Los números libres se calculan en memoria entre numero_inicio y numero_fin
  const listaNumeros = useMemo(() => {
    const arr = [];
    for (let i = sorteo.numeroInicio; i <= sorteo.numeroFin; i++) arr.push(i);
    return arr;
  }, [sorteo.numeroInicio, sorteo.numeroFin]);

  const toggleNumero = (num) => {
    const asignado = mapaAsignados.get(num);
    if (asignado) {
      setNumeroInspeccionado(asignado);
      return;
    }
    setSeleccionados((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  // Procesar carga rápida por texto (ej: "4, 15, 28, 90")
  const handleAplicarTextoRapido = () => {
    const encontrados = textoRapido.match(/\d+/g);
    if (!encontrados || encontrados.length === 0) {
      mostrarToast('No se encontraron números válidos en el texto', 'error');
      return;
    }
    const libresNuevos = [];
    const ocupados = [];
    const fueraDeRango = [];

    encontrados.forEach((str) => {
      const n = parseInt(str, 10);
      if (n < sorteo.numeroInicio || n > sorteo.numeroFin) {
        fueraDeRango.push(n);
      } else if (mapaAsignados.has(n)) {
        ocupados.push(n);
      } else if (!libresNuevos.includes(n)) {
        libresNuevos.push(n);
      }
    });

    if (libresNuevos.length > 0) {
      setSeleccionados((prev) =>
        Array.from(new Set([...prev, ...libresNuevos])).sort((a, b) => a - b)
      );
      setTextoRapido('');
    }

    if (ocupados.length > 0) {
      mostrarToast(
        `Seleccionados ${libresNuevos.length}. Ya ocupados: ${ocupados.join(', ')}`,
        'info'
      );
    } else if (fueraDeRango.length > 0) {
      mostrarToast(`Fuera de rango: ${fueraDeRango.join(', ')}`, 'error');
    } else {
      mostrarToast(`${libresNuevos.length} número(s) seleccionado(s)`);
    }
  };

  const handleConfirmarAsignacion = async (datos) => {
    await onAsignarNumeros(sorteo.id, seleccionados, datos);
    setSeleccionados([]);
    setModalAsignarAbierto(false);
    if (participanteObjetivo) onCancelarModoAgregar();
  };

  const handleToggleEstadoInspeccionado = async () => {
    if (!numeroInspeccionado || procesandoAccion) return;
    const nuevoEstado = numeroInspeccionado.estadoPago === 'PAGADO' ? 'RESERVADO' : 'PAGADO';
    setProcesandoAccion(true);
    try {
      await onCambiarEstadoPago(sorteo.id, numeroInspeccionado.numero, nuevoEstado);
      setNumeroInspeccionado((prev) => (prev ? { ...prev, estadoPago: nuevoEstado } : null));
    } finally {
      setProcesandoAccion(false);
    }
  };

  const handleLiberarInspeccionado = async () => {
    if (!numeroInspeccionado || procesandoAccion) return;
    setProcesandoAccion(true);
    try {
      await onLiberarNumero(sorteo.id, numeroInspeccionado.numero);
      setNumeroInspeccionado(null);
    } finally {
      setProcesandoAccion(false);
    }
  };

  return (
    <div>
      {/* Banner si estamos agregando números a un participante específico */}
      {participanteObjetivo && (
        <div className="mb-4 p-3.5 rounded-2xl bg-blue-600 text-white flex items-center justify-between gap-3 shadow-sm">
          <div className="text-sm">
            <span className="opacity-85 block text-xs">Modo agregar más números a:</span>
            <strong className="font-bold text-base">{participanteObjetivo.nombre}</strong>
          </div>
          <button
            onClick={onCancelarModoAgregar}
            className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold transition cursor-pointer"
          >
            Salir
          </button>
        </div>
      )}

      {/* Leyenda + Botón Carga Rápida */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-white border border-slate-300" /> Libre
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-amber-400" /> Reservado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500" /> Pagado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-blue-600" /> Seleccionado
          </span>
        </div>

        <button
          onClick={() => setCargaRapidaAbierta(!cargaRapidaAbierta)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
        >
          Carga rápida por texto
          {cargaRapidaAbierta ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Panel Carga Rápida por Texto */}
      {cargaRapidaAbierta && (
        <div className="mb-4 p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={textoRapido}
            onChange={(e) => setTextoRapido(e.target.value)}
            placeholder="Pegá los números separados por coma o espacio (ej: 4, 15, 28)"
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleAplicarTextoRapido}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Seleccionar
          </button>
        </div>
      )}

      {/* Grilla Responsiva (5 cols móvil, 10 cols escritorio) */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
        {listaNumeros.map((num) => {
          const asignado = mapaAsignados.get(num);
          const estaSeleccionado = seleccionados.includes(num);

          let estilos =
            'bg-white border-slate-200 text-slate-800 hover:border-slate-400 active:scale-95';
          if (estaSeleccionado) {
            estilos =
              'bg-blue-600 border-blue-700 text-white shadow-sm ring-2 ring-blue-300 scale-[1.02]';
          } else if (asignado?.estadoPago === 'PAGADO') {
            estilos = 'bg-emerald-500 border-emerald-600 text-white hover:bg-emerald-600';
          } else if (asignado?.estadoPago === 'RESERVADO') {
            estilos = 'bg-amber-400 border-amber-500 text-amber-950 hover:bg-amber-500';
          }

          return (
            <button
              key={num}
              onClick={() => toggleNumero(num)}
              className={`h-12 rounded-xl border font-bold text-sm sm:text-base flex flex-col items-center justify-center transition select-none cursor-pointer ${estilos}`}
            >
              <span>{formatearNumero(num, sorteo.numeroFin)}</span>
              {asignado && (
                <span className="text-[9px] font-medium truncate max-w-[90%] opacity-90 leading-none mt-0.5">
                  {mapaParticipantes.get(asignado.participanteId)?.nombre.split(' ')[0]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Barra Flotante Inferior de Selección */}
      {seleccionados.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-xl mx-auto">
          <div className="bg-slate-900 text-white rounded-2xl p-3.5 shadow-2xl flex items-center justify-between gap-3 border border-slate-700">
            <div className="min-w-0">
              <div className="text-xs text-slate-300">
                {seleccionados.length} seleccionado(s) ·{' '}
                <strong className="text-emerald-400">
                  {formatearMoneda(seleccionados.length * sorteo.precioNumero)}
                </strong>
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                N° {seleccionados.map((n) => formatearNumero(n, sorteo.numeroFin)).join(', ')}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setSeleccionados([])}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Limpiar selección"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={() => setModalAsignarAbierto(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                Asignar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Asignación */}
      {modalAsignarAbierto && (
        <ModalAsignarNumeros
          sorteo={sorteo}
          seleccionados={seleccionados}
          participantePreseleccionado={participanteObjetivo}
          onClose={() => setModalAsignarAbierto(false)}
          onConfirmar={handleConfirmarAsignacion}
        />
      )}

      {/* Modal Tarjeta Rápida de Número Ocupado */}
      {numeroInspeccionado && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-6 shadow-2xl">
            {(() => {
              const dueno = mapaParticipantes.get(numeroInspeccionado.participanteId);
              const todosSusNumeros = sorteo.numerosAsignados
                .filter((n) => n.participanteId === numeroInspeccionado.participanteId)
                .sort((a, b) => a.numero - b.numero);

              return (
                <>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-xl ${
                          numeroInspeccionado.estadoPago === 'PAGADO'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {formatearNumero(numeroInspeccionado.numero, sorteo.numeroFin)}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {dueno?.nombre || 'Participante'}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <span
                            className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full ${
                              numeroInspeccionado.estadoPago === 'PAGADO'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {numeroInspeccionado.estadoPago}
                          </span>
                          {dueno?.telefono && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {dueno.telefono}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setNumeroInspeccionado(null)}
                      disabled={procesandoAccion}
                      className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {dueno?.notas && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 mb-4">
                      {dueno.notas}
                    </p>
                  )}

                  <div className="mb-5">
                    <span className="text-xs font-semibold text-slate-500 block mb-2">
                      Todos sus números en este sorteo ({todosSusNumeros.length}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {todosSusNumeros.map((n) => (
                        <span
                          key={n.numero}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            n.estadoPago === 'PAGADO'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {formatearNumero(n.numero, sorteo.numeroFin)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={handleToggleEstadoInspeccionado}
                      disabled={procesandoAccion}
                      className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 ${
                        numeroInspeccionado.estadoPago === 'PAGADO'
                          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {procesandoAccion ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : numeroInspeccionado.estadoPago === 'PAGADO' ? (
                        <>
                          <Clock className="w-4 h-4" /> Pasar a Reservado (Debe)
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" /> Marcar como Pagado
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        const pId = numeroInspeccionado.participanteId;
                        setNumeroInspeccionado(null);
                        onIniciarModoAgregar(pId);
                      }}
                      disabled={procesandoAccion}
                      className="w-full py-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" /> Agregarle más números
                    </button>

                    <button
                      onClick={handleLiberarInspeccionado}
                      disabled={procesandoAccion}
                      className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" /> Liberar este número
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODAL ASIGNAR NÚMEROS (AUTOCOMPLETE + CHIPS + NUEVO PARTICIPANTE)
// ============================================================================
function ModalAsignarNumeros({
  sorteo,
  seleccionados,
  participantePreseleccionado,
  onClose,
  onConfirmar,
}) {
  const [busqueda, setBusqueda] = useState(participantePreseleccionado?.nombre || '');
  const [participanteId, setParticipanteId] = useState(participantePreseleccionado?.id || null);
  const [telefono, setTelefono] = useState('');
  const [notas, setNotas] = useState('');
  const [estadoPago, setEstadoPago] = useState('PAGADO');
  const [guardando, setGuardando] = useState(false);

  const sugerencias = useMemo(() => {
    if (!busqueda.trim()) return sorteo.participantes.slice(0, 6);
    const q = busqueda.toLowerCase();
    return sorteo.participantes.filter((p) => p.nombre.toLowerCase().includes(q));
  }, [busqueda, sorteo.participantes]);

  const handleGuardar = async (e) => {
    e.preventDefault();
    if ((!participanteId && !busqueda.trim()) || guardando) return;
    setGuardando(true);
    try {
      await onConfirmar({
        participanteId,
        nuevoNombre: busqueda.trim(),
        nuevoTelefono: telefono,
        nuevoNotas: notas,
        estadoPago,
      });
    } catch {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Asignar {seleccionados.length} número(s)
            </h3>
            <p className="text-xs text-slate-500">
              Total: {formatearMoneda(seleccionados.length * sorteo.precioNumero)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleGuardar} className="space-y-4">
          {/* Buscador / Nombre */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Participante (buscá uno existente o escribí uno nuevo)
            </label>
            <input
              type="text"
              autoFocus
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setParticipanteId(null);
              }}
              placeholder="Ej: Juan Pérez"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
            />
          </div>

          {/* Chips de participantes recientes / sugeridos */}
          {sugerencias.length > 0 && !participanteId && (
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                Participantes en este sorteo:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sugerencias.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setParticipanteId(p.id);
                      setBusqueda(p.nombre);
                    }}
                    className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-xs font-semibold text-slate-700 transition cursor-pointer"
                  >
                    {p.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Teléfono y notas solo si es participante nuevo */}
          {!participanteId && busqueda.trim().length > 0 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  WhatsApp del nuevo participante (Opcional)
                </label>
                <input
                  type="tel"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Ej: 5493446..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  Notas (Opcional)
                </label>
                <input
                  type="text"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Ej: Amigo del trabajo, paga el viernes"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                />
              </div>
            </div>
          )}

          {/* Selector Grande Pagado / Reservado */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Estado de Pago
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEstadoPago('PAGADO')}
                className={`py-3 px-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                  estadoPago === 'PAGADO'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Check className="w-4 h-4" /> Pagado
              </button>
              <button
                type="button"
                onClick={() => setEstadoPago('RESERVADO')}
                className={`py-3 px-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                  estadoPago === 'RESERVADO'
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Clock className="w-4 h-4" /> Reservado
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={(!participanteId && !busqueda.trim()) || guardando}
            className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {guardando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Guardando...
              </>
            ) : (
              'Confirmar Asignación'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
