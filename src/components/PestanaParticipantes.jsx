import React, { useState, useMemo } from 'react';
import { Search, Phone, Check, Clock, Plus, MessageCircle } from 'lucide-react';
import { formatearMoneda, formatearNumero } from '../utils/formatters';

export default function PestanaParticipantes({
  sorteo,
  onCambiarEstadoPago,
  onIniciarModoAgregar,
}) {
  const [busqueda, setBusqueda] = useState('');
  const [soloDeudores, setSoloDeudores] = useState(false);
  const [cambiandoKey, setCambiandoKey] = useState(null);

  const listaEnriquecida = useMemo(() => {
    return sorteo.participantes
      .map((p) => {
        const numeros = sorteo.numerosAsignados
          .filter((n) => n.participanteId === p.id)
          .sort((a, b) => a.numero - b.numero);
        const pagados = numeros.filter((n) => n.estadoPago === 'PAGADO');
        const reservados = numeros.filter((n) => n.estadoPago === 'RESERVADO');
        return {
          ...p,
          numeros,
          montoPagado: pagados.length * sorteo.precioNumero,
          montoAdeudado: reservados.length * sorteo.precioNumero,
          reservados,
        };
      })
      .filter((p) => p.numeros.length > 0)
      .filter((p) => {
        if (soloDeudores && p.montoAdeudado === 0) return false;
        if (!busqueda.trim()) return true;
        const q = busqueda.toLowerCase();
        const coincideNombre = p.nombre.toLowerCase().includes(q);
        const coincideNumero = p.numeros.some((n) =>
          formatearNumero(n.numero, sorteo.numeroFin).includes(q)
        );
        return coincideNombre || coincideNumero;
      });
  }, [sorteo, busqueda, soloDeudores]);

  const handleTogglePago = async (numero, estadoActual) => {
    if (cambiandoKey !== null) return;
    const nuevoEstado = estadoActual === 'PAGADO' ? 'RESERVADO' : 'PAGADO';
    setCambiandoKey(numero);
    try {
      await onCambiarEstadoPago(sorteo.id, numero, nuevoEstado);
    } finally {
      setCambiandoKey(null);
    }
  };

  const abrirWhatsApp = (p) => {
    const numsStr = p.numeros.map((n) => formatearNumero(n.numero, sorteo.numeroFin)).join(', ');
    let mensaje = '';
    if (p.montoAdeudado > 0) {
      const debidosStr = p.reservados
        .map((n) => formatearNumero(n.numero, sorteo.numeroFin))
        .join(', ');
      mensaje = `Hola ${p.nombre}, te escribo por el sorteo "${sorteo.titulo}". Tenés reservados los números ${debidosStr} por un total de ${formatearMoneda(
        p.montoAdeudado
      )}.${sorteo.aliasPago ? ` Alias: ${sorteo.aliasPago}` : ''}`;
    } else {
      mensaje = `Hola ${p.nombre}, ¡gracias por participar en "${sorteo.titulo}"! Tus números confirmados son: ${numsStr}. ¡Mucha suerte!`;
    }
    const tel = p.telefono ? p.telefono.replace(/\D/g, '') : '';
    const url = `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Buscador y Filtro */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o número..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="flex bg-slate-200/70 p-1 rounded-xl shrink-0">
          <button
            onClick={() => setSoloDeudores(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              !soloDeudores ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setSoloDeudores(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              soloDeudores ? 'bg-amber-400 text-amber-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            Solo Deudores
          </button>
        </div>
      </div>

      {/* Lista de Tarjetas */}
      {listaEnriquecida.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No hay participantes que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="space-y-3">
          {listaEnriquecida.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{p.nombre}</h3>
                  {p.telefono && (
                    <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {p.telefono}
                    </span>
                  )}
                  {p.notas && (
                    <p className="text-xs text-slate-500 mt-1 italic">{p.notas}</p>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold text-emerald-700">
                    Pagó: {formatearMoneda(p.montoPagado)}
                  </div>
                  {p.montoAdeudado > 0 && (
                    <div className="text-xs font-bold text-amber-700">
                      Debe: {formatearMoneda(p.montoAdeudado)}
                    </div>
                  )}
                </div>
              </div>

              {/* Badges de Números (clickeables para cambiar estado rápido) */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {p.numeros.map((n) => (
                  <button
                    key={n.numero}
                    disabled={cambiandoKey === n.numero}
                    onClick={() => handleTogglePago(n.numero, n.estadoPago)}
                    title="Tocá para alternar entre Pagado y Reservado"
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                      n.estadoPago === 'PAGADO'
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                    }`}
                  >
                    {formatearNumero(n.numero, sorteo.numeroFin)}
                    {n.estadoPago === 'PAGADO' ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                  </button>
                ))}
              </div>

              {/* Botones de Acción */}
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => onIniciarModoAgregar(p.id)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar números
                </button>
                <button
                  onClick={() => abrirWhatsApp(p)}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {p.montoAdeudado > 0 ? 'Recordar pago' : 'Enviar comprobante'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
