import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileImage,
  Dices,
  Trophy,
  Sparkles,
  Download,
  Upload,
  Lock,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  formatearMoneda,
  formatearNumero,
  obtenerIndiceAleatorioSeguro,
} from '../utils/formatters';
import {
  generarYDescargarFlyerPNG,
  PLANTILLA_DEFAULT,
  PLANTILLA_SALAMIN_QUESO,
  SALAMIN_TEMPLATE_PATH,
} from '../utils/flyerCanvas';

export default function PestanaFlyerYSorteo({
  sorteo,
  organizadorId,
  isDemo,
  esCarolina,
  onCambiarPlantillaFlyer,
  onGuardarGanadores,
  onReiniciarResultados,
  onSubirComprobante,
  mostrarToast,
}) {
  const [modoActivo, setModoActivo] = useState('FLYER'); // 'FLYER' | 'BOLILLERO' | 'QUINIELA'
  const [cambiandoPlantilla, setCambiandoPlantilla] = useState(false);
  const [descargandoFlyer, setDescargandoFlyer] = useState(false);
  const [fondoSalaminError, setFondoSalaminError] = useState(false);

  // Estados Bolillero
  const [incluirReservadosBolillero, setIncluirReservadosBolillero] = useState(false);
  const [girando, setGirando] = useState(false);
  const [numeroGirando, setNumeroGirando] = useState(null);
  const intervalRef = useRef(null);

  // Estados Quiniela Entre Ríos
  const [incluirReservadosQuiniela, setIncluirReservadosQuiniela] = useState(false);
  const [comprobanteSubidoUrl, setComprobanteSubidoUrl] = useState(null);
  const comprobanteUrl = comprobanteSubidoUrl ?? sorteo.comprobanteLoteriaUrl ?? null;
  const [subiendoCaptura, setSubiendoCaptura] = useState(false);
  const [pizarraLogs, setPizarraLogs] = useState([]);
  const [ganadoresQuinielaTemp, setGanadoresQuinielaTemp] = useState([]);
  const [inputPuestoValor, setInputPuestoValor] = useState('');
  const [publicando, setPublicando] = useState(false);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const mapaParticipantes = useMemo(() => {
    const m = new Map();
    sorteo.participantes.forEach((p) => m.set(p.id, p));
    return m;
  }, [sorteo.participantes]);

  const mapaAsignados = useMemo(() => {
    const m = new Map();
    sorteo.numerosAsignados.forEach((n) => m.set(n.numero, n));
    return m;
  }, [sorteo.numerosAsignados]);

  const ocupadosSet = useMemo(
    () => new Set(sorteo.numerosAsignados.map((n) => n.numero)),
    [sorteo.numerosAsignados]
  );

  const plantillaActiva = esCarolina
    ? sorteo.plantillaFlyer || PLANTILLA_DEFAULT
    : PLANTILLA_DEFAULT;

  const esPlantillaSalamin = plantillaActiva === PLANTILLA_SALAMIN_QUESO && !fondoSalaminError;

  const totalNumeros = sorteo.numeroFin - sorteo.numeroInicio + 1;
  const libresCount = totalNumeros - ocupadosSet.size;
  const colsNum = totalNumeros <= 50 ? 5 : 10;
  const colsPreview = colsNum === 5 ? 'grid-cols-5' : 'grid-cols-10';
  const rowsPreview = Math.ceil(Math.min(100, totalNumeros) / colsNum);
  const cellHeightClass = rowsPreview > 6 ? 'h-4' : 'h-6';

  const handleSeleccionarPlantilla = async (nuevaPlantilla) => {
    if (!esCarolina || cambiandoPlantilla || nuevaPlantilla === plantillaActiva) return;
    setCambiandoPlantilla(true);
    try {
      await onCambiarPlantillaFlyer(sorteo.id, nuevaPlantilla);
    } finally {
      setCambiandoPlantilla(false);
    }
  };

  const handleDescargarFlyer = async () => {
    if (descargandoFlyer) return;
    setDescargandoFlyer(true);
    try {
      const { usadaFallback } = await generarYDescargarFlyerPNG({
        ...sorteo,
        plantillaFlyer: plantillaActiva,
      });
      if (usadaFallback) {
        mostrarToast('No se encontró el fondo personalizado; se descargó el flyer estándar', 'info');
      } else {
        mostrarToast('Flyer PNG descargado');
      }
    } catch {
      mostrarToast('No se pudo generar el Flyer PNG', 'error');
    } finally {
      setDescargandoFlyer(false);
    }
  };

  // Ganadores publicados en BD (premios con numero_ganador != null)
  const ganadoresPublicados = useMemo(() => {
    return sorteo.premios
      .filter((p) => p.numeroGanador !== null && p.numeroGanador !== undefined)
      .map((p) => {
        const asignado = mapaAsignados.get(p.numeroGanador);
        const dueno = asignado ? mapaParticipantes.get(asignado.participanteId) : null;
        return {
          premioId: p.id,
          premioOrden: p.orden,
          premioDescripcion: p.descripcion,
          numeroGanador: p.numeroGanador,
          puestoQuiniela: p.puestoQuiniela,
          participanteNombre: dueno?.nombre || 'Número asignado',
        };
      });
  }, [sorteo.premios, mapaAsignados, mapaParticipantes]);

  const tieneResultadoPublicado = ganadoresPublicados.length > 0;

  // Ejecutar Bolillero Aleatorio con crypto.getRandomValues()
  const handleIniciarBolillero = () => {
    if (girando) return;
    const elegibles = sorteo.numerosAsignados.filter((n) =>
      incluirReservadosBolillero ? true : n.estadoPago === 'PAGADO'
    );

    if (elegibles.length < sorteo.premios.length) {
      mostrarToast(
        `Necesitás al menos ${sorteo.premios.length} número(s) elegible(s) para sortear.`,
        'error'
      );
      return;
    }

    setGirando(true);
    let ticks = 0;
    intervalRef.current = setInterval(async () => {
      const idx = obtenerIndiceAleatorioSeguro(elegibles.length);
      setNumeroGirando(elegibles[idx].numero);
      ticks++;

      if (ticks >= 22) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;

        const bolsa = [...elegibles];
        const ganadores = sorteo.premios.map((premio) => {
          const idxGanador = obtenerIndiceAleatorioSeguro(bolsa.length);
          const elegido = bolsa.splice(idxGanador, 1)[0];
          return {
            premioId: premio.id,
            numeroGanador: elegido.numero,
            puestoQuiniela: null,
          };
        });

        try {
          await onGuardarGanadores({
            sorteoId: sorteo.id,
            modoSorteo: 'BOLILLERO',
            ganadores,
          });
        } finally {
          setGirando(false);
        }
      }
    }, 90);
  };

  // Subir captura oficial comprimida al bucket comprobantes-loteria
  const handleSubirCaptura = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (isDemo) {
      mostrarToast('La subida de capturas está deshabilitada en Modo Prueba.', 'error');
      return;
    }

    setSubiendoCaptura(true);
    try {
      const url = await onSubirComprobante(organizadorId, sorteo.id, file);
      setComprobanteSubidoUrl(url);
      mostrarToast('Captura oficial subida correctamente');
    } catch (err) {
      mostrarToast(err?.message || 'Error al subir la captura', 'error');
    } finally {
      setSubiendoCaptura(false);
    }
  };

  // Regla de negocio Quiniela Entre Ríos:
  // - Si nadie compró/pagó el número, se marca vacante y se salta al siguiente puesto.
  // - Si el mismo número vuelve a salir más abajo, gana también el siguiente premio.
  const handleAgregarPuestoQuiniela = (e) => {
    e.preventDefault();
    if (ganadoresQuinielaTemp.length >= sorteo.premios.length) return;
    const numIngresado = parseInt(inputPuestoValor, 10);
    if (isNaN(numIngresado)) return;

    const puestoActual = pizarraLogs.length + 1;
    const encontrado = sorteo.numerosAsignados.find(
      (n) =>
        n.numero === numIngresado &&
        (incluirReservadosQuiniela ? true : n.estadoPago === 'PAGADO')
    );

    if (!encontrado) {
      setPizarraLogs((prev) => [
        ...prev,
        {
          puesto: puestoActual,
          numero: numIngresado,
          estado: 'VACANTE',
          mensaje: `Puesto ${puestoActual}: N° ${formatearNumero(
            numIngresado,
            sorteo.numeroFin
          )} — Vacante (no comprado/pago). Se pasa al siguiente puesto.`,
        },
      ]);
    } else {
      const premioActual = sorteo.premios[ganadoresQuinielaTemp.length];
      const dueno = mapaParticipantes.get(encontrado.participanteId);
      const nuevoGanador = {
        premioId: premioActual.id,
        premioOrden: premioActual.orden,
        premioDescripcion: premioActual.descripcion,
        numeroGanador: encontrado.numero,
        participanteNombre: dueno?.nombre || 'Desconocido',
        puestoQuiniela: puestoActual,
      };
      setGanadoresQuinielaTemp((prev) => [...prev, nuevoGanador]);
      setPizarraLogs((prev) => [
        ...prev,
        {
          puesto: puestoActual,
          numero: numIngresado,
          estado: 'GANADOR',
          mensaje: `Puesto ${puestoActual}: N° ${formatearNumero(
            numIngresado,
            sorteo.numeroFin
          )} — ¡GANÓ el ${premioActual.orden}º Premio! (${nuevoGanador.participanteNombre})`,
        },
      ]);
    }
    setInputPuestoValor('');
  };

  const handleDeshacerUltimoPuesto = () => {
    if (pizarraLogs.length === 0) return;
    const ultimo = pizarraLogs[pizarraLogs.length - 1];
    setPizarraLogs((prev) => prev.slice(0, -1));
    if (ultimo.estado === 'GANADOR') {
      setGanadoresQuinielaTemp((prev) => prev.slice(0, -1));
    }
  };

  const handlePublicarQuiniela = async () => {
    if (publicando) return;
    setPublicando(true);
    try {
      await onGuardarGanadores({
        sorteoId: sorteo.id,
        modoSorteo: 'QUINIELA',
        ganadores: ganadoresQuinielaTemp,
        comprobanteLoteriaUrl: comprobanteUrl,
      });
    } finally {
      setPublicando(false);
    }
  };

  const handleReiniciar = async () => {
    await onReiniciarResultados(sorteo.id);
    setPizarraLogs([]);
    setGanadoresQuinielaTemp([]);
    setComprobanteSubidoUrl(null);
  };

  return (
    <div className="space-y-5">
      {/* Selector de sub-sección */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setModoActivo('FLYER')}
          className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold flex flex-col items-center gap-1.5 transition cursor-pointer ${
            modoActivo === 'FLYER'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FileImage className="w-5 h-5" />
          Flyer PNG
        </button>
        <button
          onClick={() => setModoActivo('BOLILLERO')}
          className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold flex flex-col items-center gap-1.5 transition cursor-pointer ${
            modoActivo === 'BOLILLERO'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Dices className="w-5 h-5" />
          Bolillero
        </button>
        <button
          onClick={() => setModoActivo('QUINIELA')}
          className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold flex flex-col items-center gap-1.5 transition cursor-pointer ${
            modoActivo === 'QUINIELA'
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Trophy className="w-5 h-5" />
          Quiniela ER
        </button>
      </div>

      {/* Placa Oficial de Ganadores (si ya existen ganadores guardados) */}
      {tieneResultadoPublicado && modoActivo !== 'FLYER' && (
        <div className="bg-white rounded-3xl border-2 border-emerald-500 p-6 shadow-md">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-lg">
              <Sparkles className="w-5 h-5" />
              Placa Oficial de Ganadores
            </div>
            {sorteo.modoSorteo && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                Modo: {sorteo.modoSorteo}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {ganadoresPublicados.map((g) => (
              <div
                key={g.premioId}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200"
              >
                <div>
                  <span className="text-xs font-bold uppercase text-emerald-700">
                    {g.premioOrden}º Premio · {g.premioDescripcion}
                  </span>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    {g.participanteNombre}
                  </div>
                  {g.puestoQuiniela && (
                    <span className="text-[11px] text-slate-500">
                      Salió en el puesto {g.puestoQuiniela} de la pizarra
                    </span>
                  )}
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                  {formatearNumero(g.numeroGanador, sorteo.numeroFin)}
                </div>
              </div>
            ))}
          </div>

          {sorteo.comprobanteLoteriaUrl && (
            <div className="mt-4">
              <span className="text-xs font-bold text-slate-500 block mb-2">
                Respaldo oficial de la pizarra:
              </span>
              <img
                src={sorteo.comprobanteLoteriaUrl}
                alt="Comprobante oficial de Quiniela"
                className="w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          )}

          <button
            onClick={handleReiniciar}
            className="mt-5 w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
          >
            Reiniciar resultado y volver a sortear
          </button>
        </div>
      )}

      {/* SUB-SECCIÓN A: FLYER PNG */}
      {modoActivo === 'FLYER' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">
                {esPlantillaSalamin
                  ? 'Flyer Salamín & Queso Actualizado'
                  : 'Flyer Estándar Actualizado'}
              </h3>
              <p className="text-xs text-slate-500">
                Formato 1080×1920 listo para estados de WhatsApp/Instagram (sin nombres para
                privacidad).
              </p>
            </div>
            <button
              onClick={handleDescargarFlyer}
              disabled={descargandoFlyer}
              className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm cursor-pointer"
            >
              {descargandoFlyer ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Descargar Flyer PNG
                </>
              )}
            </button>
          </div>

          {/* Selector exclusivo para Carolina */}
          {esCarolina && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <span className="block text-xs font-bold text-amber-950">
                  Estilo de Flyer para este sorteo
                </span>
                <span className="text-[11px] text-amber-800">
                  La elección queda guardada únicamente para este sorteo.
                </span>
              </div>
              <div className="flex bg-white p-1 rounded-xl border border-amber-200 shrink-0">
                <button
                  type="button"
                  disabled={cambiandoPlantilla}
                  onClick={() => handleSeleccionarPlantilla(PLANTILLA_DEFAULT)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    plantillaActiva === PLANTILLA_DEFAULT
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Estándar (Default)
                </button>
                <button
                  type="button"
                  disabled={cambiandoPlantilla}
                  onClick={() => handleSeleccionarPlantilla(PLANTILLA_SALAMIN_QUESO)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    plantillaActiva === PLANTILLA_SALAMIN_QUESO
                      ? 'bg-amber-900 text-amber-50 shadow-xs'
                      : 'text-slate-600 hover:text-amber-900'
                  }`}
                >
                  Salamín &amp; Queso
                </button>
              </div>
            </div>
          )}

          {/* Vista Previa Compacta */}
          {esPlantillaSalamin ? (
            <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-amber-900/30 shadow-md relative aspect-[9/16] bg-amber-950 select-none">
              <img
                src={SALAMIN_TEMPLATE_PATH}
                alt="Plantilla Salamín y Queso"
                onError={() => setFondoSalaminError(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Cartel superior (~Y 6.3%..21.1%) */}
              <div
                className="absolute left-[16%] right-[16%] flex flex-col items-center justify-center text-center px-2"
                style={{ top: '6.8%', height: '14%' }}
              >
                <div className="font-extrabold text-[13px] text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] leading-tight truncate max-w-full">
                  {sorteo.titulo}
                </div>
                <div className="inline-block bg-emerald-500 text-slate-950 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full mt-1 shadow-xs">
                  Valor: {formatearMoneda(sorteo.precioNumero)} c/u
                </div>
                <div className="mt-1 space-y-0.5 text-[9px] font-semibold text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] max-w-full">
                  {sorteo.premios.slice(0, 3).map((p) => (
                    <div key={p.id || p.orden} className="truncate">
                      {p.orden}º Premio: {p.descripcion}
                    </div>
                  ))}
                </div>
              </div>

              {/* Zona central sobre tablero claro (~X 12%..88%, ~Y 44.3%..80.5% debajo del broche) */}
              <div
                className="absolute left-[12.5%] right-[12.5%] flex flex-col justify-between py-1"
                style={{ top: '44.4%', bottom: '19.5%' }}
              >
                <div className="flex items-center justify-center gap-3 text-[8px] font-bold text-slate-800 mb-1">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-white border border-slate-400 inline-block" />
                    Disponible
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-700 inline-block" />
                    Ocupado / Vendido
                  </span>
                </div>

                <div className={`grid ${colsPreview} gap-0.5 my-auto`}>
                  {Array.from({ length: Math.min(100, totalNumeros) }, (_, i) => {
                    const num = sorteo.numeroInicio + i;
                    const ocupado = ocupadosSet.has(num);
                    return (
                      <div
                        key={num}
                        className={`${cellHeightClass} rounded-[3px] flex items-center justify-center text-[7px] font-bold ${
                          ocupado
                            ? 'bg-slate-700 text-slate-400 line-through decoration-red-500'
                            : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                      >
                        {formatearNumero(num, sorteo.numeroFin)}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cartel inferior (~Y 84.6%..93%) */}
              <div
                className="absolute left-[24%] right-[24%] flex flex-col items-center justify-center text-center px-1"
                style={{ top: '84.8%', height: '8.2%' }}
              >
                <div className="font-bold text-[9px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate max-w-full">
                  {sorteo.aliasPago ? `Alias: ${sorteo.aliasPago}` : 'Consultá por medios de pago'}
                </div>
                <div className="text-[8px] font-semibold text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate max-w-full">
                  {sorteo.whatsappContacto
                    ? `WhatsApp: ${sorteo.whatsappContacto}`
                    : 'Enviá tu comprobante'}
                </div>
                <div className="text-[7.5px] font-bold text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate max-w-full">
                  Quedan {libresCount} de {totalNumeros} disponibles
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50">
              <div className="bg-slate-900 text-white p-4 text-center border-t-4 border-emerald-500">
                <div className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                  Grilla Actualizada
                </div>
                <div className="font-extrabold text-lg mt-0.5">{sorteo.titulo}</div>
                <div className="inline-block bg-emerald-500 text-slate-950 font-extrabold text-xs px-3 py-1 rounded-full mt-2">
                  {formatearMoneda(sorteo.precioNumero)} el número
                </div>
                <div className="mt-2.5 space-y-0.5 text-[11px] text-slate-300">
                  {sorteo.premios.map((p) => (
                    <div key={p.id || p.orden}>
                      {p.orden}º Premio: {p.descripcion}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3">
                <div className="grid grid-cols-10 gap-1">
                  {Array.from(
                    { length: Math.min(100, totalNumeros) },
                    (_, i) => {
                      const num = sorteo.numeroInicio + i;
                      const ocupado = ocupadosSet.has(num);
                      return (
                        <div
                          key={num}
                          className={`aspect-square rounded flex items-center justify-center text-[9px] font-bold ${
                            ocupado
                              ? 'bg-slate-700 text-slate-400 line-through decoration-red-400'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          {formatearNumero(num, sorteo.numeroFin)}
                        </div>
                      );
                    }
                  )}
                </div>
                {totalNumeros > 100 && (
                  <p className="text-[10px] text-center text-slate-400 mt-2">
                    (La descarga PNG incluye todos los números completos)
                  </p>
                )}
              </div>

              <div className="bg-slate-200/80 p-3 text-center text-[11px] text-slate-700">
                {sorteo.aliasPago && <div className="font-bold">Alias: {sorteo.aliasPago}</div>}
                {sorteo.whatsappContacto && <div>WhatsApp: {sorteo.whatsappContacto}</div>}
              </div>
            </div>
          )}

          {esPlantillaSalamin && totalNumeros > 100 && (
            <p className="text-[11px] text-center text-slate-400">
              (La descarga PNG incluye todos los números completos)
            </p>
          )}
        </div>
      )}

      {/* SUB-SECCIÓN B: BOLILLERO ALEATORIO */}
      {modoActivo === 'BOLILLERO' && !tieneResultadoPublicado && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-xs">
          <h3 className="text-lg font-bold text-slate-900">Bolillero Aleatorio Criptográfico</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Sortea automáticamente entre los números vendidos usando aleatoriedad criptográfica del
            navegador.
          </p>

          <div className="my-6 flex justify-center">
            <div
              className={`w-28 h-28 rounded-3xl flex items-center justify-center text-4xl font-extrabold border-4 transition-all ${
                girando
                  ? 'bg-emerald-600 text-white border-emerald-300 scale-110 shadow-xl'
                  : 'bg-slate-100 text-slate-400 border-slate-200'
              }`}
            >
              {numeroGirando !== null ? formatearNumero(numeroGirando, sorteo.numeroFin) : '??'}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 mb-5 cursor-pointer">
            <input
              type="checkbox"
              checked={incluirReservadosBolillero}
              onChange={(e) => setIncluirReservadosBolillero(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            Incluir números reservados (impagos)
          </label>

          <div>
            <button
              onClick={handleIniciarBolillero}
              disabled={girando}
              className="px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              {girando ? 'Sorteando...' : 'Girar Bolillero'}
            </button>
          </div>
        </div>
      )}

      {/* SUB-SECCIÓN C: QUINIELA NOCTURNA DE ENTRE RÍOS */}
      {modoActivo === 'QUINIELA' && !tieneResultadoPublicado && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Resolución por Quiniela (Entre Ríos)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ingresá las terminaciones puesto por puesto desde el 1º lugar. Si un número no fue
              comprado/pago se marca vacante y pasa al siguiente puesto; si se repite, vuelve a
              ganar.
            </p>
          </div>

          {/* Subida de captura oficial */}
          {isDemo ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2.5">
              <Lock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                La subida de capturas oficiales está deshabilitada en el Modo Prueba.
              </span>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300">
              <label className="flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
                  {subiendoCaptura ? (
                    <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-blue-600" />
                  )}
                  <span>
                    {subiendoCaptura
                      ? 'Comprimiendo y subiendo captura...'
                      : comprobanteUrl
                      ? 'Captura oficial subida (tocá para cambiar)'
                      : 'Subir captura de la pizarra oficial (respaldo)'}
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={subiendoCaptura}
                  onChange={handleSubirCaptura}
                  className="hidden"
                />
              </label>
              {comprobanteUrl && (
                <img
                  src={comprobanteUrl}
                  alt="Vista previa comprobante"
                  className="mt-3 max-h-40 rounded-lg border border-slate-200 mx-auto"
                />
              )}
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={incluirReservadosQuiniela}
              onChange={(e) => setIncluirReservadosQuiniela(e.target.checked)}
              className="rounded text-blue-600"
            />
            Considerar válidos los números reservados sin pagar
          </label>

          {/* Carga paso a paso */}
          {ganadoresQuinielaTemp.length < sorteo.premios.length ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-blue-700">
                Evaluando para: {sorteo.premios[ganadoresQuinielaTemp.length]?.orden}º Premio (
                {sorteo.premios[ganadoresQuinielaTemp.length]?.descripcion})
              </div>
              <form onSubmit={handleAgregarPuestoQuiniela} className="flex gap-2">
                <input
                  type="number"
                  value={inputPuestoValor}
                  onChange={(e) => setInputPuestoValor(e.target.value)}
                  placeholder={`Número del Puesto ${pizarraLogs.length + 1} de la pizarra...`}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm cursor-pointer"
                >
                  Evaluar
                </button>
              </form>
            </div>
          ) : (
            <button
              onClick={handlePublicarQuiniela}
              disabled={publicando}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {publicando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Publicando...
                </>
              ) : (
                'Confirmar y Publicar Placa de Ganadores'
              )}
            </button>
          )}

          {/* Historial de evaluación de la pizarra */}
          {pizarraLogs.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-400">
                  Evaluación de pizarra
                </span>
                <button
                  type="button"
                  onClick={handleDeshacerUltimoPuesto}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Deshacer último
                </button>
              </div>
              {pizarraLogs.map((log, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-xl text-xs font-medium border ${
                    log.estado === 'GANADOR'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {log.mensaje}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
