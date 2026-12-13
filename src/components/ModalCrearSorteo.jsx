import React, { useState } from 'react';
import { X, AlertCircle, Loader2 } from 'lucide-react';

export default function ModalCrearSorteo({ isDemo, esCarolina, onClose, onCrear }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precioNumero, setPrecioNumero] = useState('2000');
  const [numeroInicio, setNumeroInicio] = useState('1');
  const [numeroFin, setNumeroFin] = useState(isDemo ? '50' : '100');
  const [aliasPago, setAliasPago] = useState('');
  const [whatsappContacto, setWhatsappContacto] = useState('');
  const [plantillaFlyer, setPlantillaFlyer] = useState('DEFAULT');
  const [premios, setPremios] = useState(['', '']);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const ini = parseInt(numeroInicio, 10);
    const fin = parseInt(numeroFin, 10);
    const precio = parseFloat(precioNumero);

    if (!titulo.trim()) return setError('Ingresá un título para el sorteo.');
    if (isNaN(precio) || precio < 0) return setError('Ingresá un precio válido.');
    if (isNaN(ini) || isNaN(fin) || fin <= ini) {
      return setError('El número final debe ser mayor al inicial.');
    }

    const cantidad = fin - ini + 1;
    if (isDemo && cantidad > 50) {
      return setError('En Modo Prueba el máximo permitido es de 50 números por sorteo.');
    }
    if (cantidad > 1000) {
      return setError('El máximo permitido por grilla es de 1000 números.');
    }

    const premiosLimpios = premios
      .map((d) => d.trim())
      .filter(Boolean)
      .map((desc, idx) => ({ orden: idx + 1, descripcion: desc }));

    if (premiosLimpios.length === 0) {
      return setError('Agregá al menos un premio.');
    }

    setGuardando(true);
    try {
      await onCrear({
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        precioNumero: precio,
        numeroInicio: ini,
        numeroFin: fin,
        aliasPago: aliasPago.trim(),
        whatsappContacto: whatsappContacto.replace(/\D/g, ''),
        plantillaFlyer: esCarolina ? plantillaFlyer : 'DEFAULT',
        premios: premiosLimpios,
      });
    } catch (err) {
      setError(err?.message || 'No se pudo crear el sorteo.');
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Nuevo Sorteo</h2>
            {isDemo && (
              <p className="text-xs text-amber-700 font-medium mt-0.5">
                Modo Prueba: máximo 50 números en la grilla.
              </p>
            )}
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

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Título del Sorteo *
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Gran Rifa Día del Padre"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Descripción (Opcional)
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Sorteo a beneficio · Se juega por Quiniela Nocturna"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Precio ($) *
              </label>
              <input
                type="number"
                value={precioNumero}
                onChange={(e) => setPrecioNumero(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Desde
              </label>
              <input
                type="number"
                value={numeroInicio}
                onChange={(e) => setNumeroInicio(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Hasta
              </label>
              <input
                type="number"
                value={numeroFin}
                onChange={(e) => setNumeroFin(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
          </div>

          {/* Premios dinámicos */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase text-slate-500">
                Premios *
              </label>
              <button
                type="button"
                onClick={() => setPremios([...premios, ''])}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                + Agregar premio
              </button>
            </div>
            <div className="space-y-2">
              {premios.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 w-7">{idx + 1}º</span>
                  <input
                    type="text"
                    value={p}
                    onChange={(e) => {
                      const copia = [...premios];
                      copia[idx] = e.target.value;
                      setPremios(copia);
                    }}
                    placeholder={`Descripción del ${idx + 1}º premio`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                  />
                  {premios.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPremios(premios.filter((_, i) => i !== idx))}
                      className="p-2 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Alias / CBU (Opcional)
              </label>
              <input
                type="text"
                value={aliasPago}
                onChange={(e) => setAliasPago(e.target.value)}
                placeholder="mi.alias.mp"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                WhatsApp (Opcional)
              </label>
              <input
                type="tel"
                value={whatsappContacto}
                onChange={(e) => setWhatsappContacto(e.target.value)}
                placeholder="5493446..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
          </div>

          {esCarolina && (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Estilo de Flyer
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlantillaFlyer('DEFAULT')}
                  className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition cursor-pointer ${
                    plantillaFlyer === 'DEFAULT'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Estándar (Default)
                </button>
                <button
                  type="button"
                  onClick={() => setPlantillaFlyer('SALAMIN_QUESO')}
                  className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition cursor-pointer ${
                    plantillaFlyer === 'SALAMIN_QUESO'
                      ? 'bg-amber-900 border-amber-800 text-amber-50'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-amber-50'
                  }`}
                >
                  Salamín &amp; Queso
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {guardando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creando...
                </>
              ) : (
                'Crear Sorteo'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
