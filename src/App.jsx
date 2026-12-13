import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  obtenerSorteos,
  crearSorteo,
  clonarSorteo,
  actualizarEstadoSorteo,
  actualizarPlantillaFlyer,
  eliminarSorteo,
  asignarNumeros,
  cambiarEstadoPagoNumero,
  liberarNumero,
  guardarGanadoresSorteo,
  reiniciarResultadosSorteo,
  subirComprobanteLoteria,
} from './services/rifasService';
import LoginScreen from './components/LoginScreen';
import VistaHome from './components/VistaHome';
import ModalCrearSorteo from './components/ModalCrearSorteo';
import EspacioTrabajoSorteo from './components/EspacioTrabajoSorteo';

const DEMO_EMAIL = 'demo@rifafugaz.com';
const CAROLINA_EMAIL = 'carolina@rifafugaz.com';

export default function App() {
  const [session, setSession] = useState(null);
  const [verificandoSesion, setVerificandoSesion] = useState(
    isSupabaseConfigured && Boolean(supabase)
  );

  const [sorteos, setSorteos] = useState([]);
  const [cargandoSorteos, setCargandoSorteos] = useState(false);

  // Navegación
  const [sorteoActivoId, setSorteoActivoId] = useState(null);
  const [tabActiva, setTabActiva] = useState('GRILLA');

  // Modales y notificaciones
  const [toast, setToast] = useState(null);
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [confirmacionEliminar, setConfirmacionEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const mostrarToast = useCallback((mensaje, tipo = 'success') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const nextSession = data?.session || null;
      setSession(nextSession);
      if (nextSession?.user?.id) setCargandoSorteos(true);
      setVerificandoSesion(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      if (nextSession?.user?.id) {
        setCargandoSorteos(true);
      } else {
        setSorteos([]);
        setSorteoActivoId(null);
        setCargandoSorteos(false);
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const user = session?.user || null;
  const userId = user?.id || null;
  const isDemo = user?.email?.toLowerCase() === DEMO_EMAIL;
  const esCarolina = user?.email?.toLowerCase() === CAROLINA_EMAIL;

  // Cargar sorteos al iniciar sesión
  useEffect(() => {
    if (!userId) return;
    let active = true;

    obtenerSorteos(userId)
      .then((lista) => {
        if (!active) return;
        setSorteos(lista);
      })
      .catch((err) => {
        if (!active) return;
        mostrarToast(err?.message || 'Error al cargar los sorteos', 'error');
      })
      .finally(() => {
        if (active) setCargandoSorteos(false);
      });

    return () => {
      active = false;
    };
  }, [userId, mostrarToast]);

  const sorteoActivo = useMemo(
    () => sorteos.find((s) => s.id === sorteoActivoId) || null,
    [sorteos, sorteoActivoId]
  );

  // Cerrar sesión
  const handleCerrarSesion = async () => {
    try {
      await supabase.auth.signOut();
      setSorteoActivoId(null);
      setSorteos([]);
    } catch (err) {
      mostrarToast(err?.message || 'No se pudo cerrar sesión', 'error');
    }
  };

  // Abrir modal crear (respetando límite de Modo Prueba)
  const handleAbrirModalCrear = () => {
    if (isDemo && sorteos.some((s) => s.estado === 'ACTIVO')) {
      mostrarToast(
        'En Modo Prueba podés tener máximo 1 sorteo activo a la vez.',
        'error'
      );
      return;
    }
    setModalCrearAbierto(true);
  };

  // Crear nuevo sorteo en Supabase
  const handleCrearSorteo = async (payload) => {
    if (isDemo && sorteos.some((s) => s.estado === 'ACTIVO')) {
      throw new Error('En Modo Prueba podés tener máximo 1 sorteo activo a la vez.');
    }
    const creado = await crearSorteo(user.id, {
      ...payload,
      plantillaFlyer: esCarolina ? payload.plantillaFlyer || 'DEFAULT' : 'DEFAULT',
    });
    setSorteos((prev) => [creado, ...prev]);
    setModalCrearAbierto(false);
    setSorteoActivoId(creado.id);
    setTabActiva('GRILLA');
    mostrarToast('Sorteo creado correctamente');
  };

  // Clonar sorteo (bloqueado en Modo Prueba)
  const handleClonarSorteo = async (sorteo) => {
    if (isDemo) return;
    try {
      const clon = await clonarSorteo(user.id, {
        ...sorteo,
        plantillaFlyer: esCarolina ? sorteo.plantillaFlyer || 'DEFAULT' : 'DEFAULT',
      });
      setSorteos((prev) => [clon, ...prev]);
      mostrarToast('Sorteo duplicado con la grilla vacía');
    } catch (err) {
      mostrarToast(err?.message || 'No se pudo duplicar el sorteo', 'error');
    }
  };

  // Cambiar estado ACTIVO / FINALIZADO
  const handleCambiarEstado = async (sorteo) => {
    const nuevoEstado = sorteo.estado === 'ACTIVO' ? 'FINALIZADO' : 'ACTIVO';
    if (
      isDemo &&
      nuevoEstado === 'ACTIVO' &&
      sorteos.some((s) => s.id !== sorteo.id && s.estado === 'ACTIVO')
    ) {
      mostrarToast(
        'En Modo Prueba solo podés tener 1 sorteo activo a la vez.',
        'error'
      );
      return;
    }

    try {
      await actualizarEstadoSorteo(sorteo.id, nuevoEstado);
      setSorteos((prev) =>
        prev.map((s) => (s.id === sorteo.id ? { ...s, estado: nuevoEstado } : s))
      );
      mostrarToast('Estado del sorteo actualizado');
    } catch (err) {
      mostrarToast(err?.message || 'Error al actualizar el estado', 'error');
    }
  };

  // Cambiar plantilla de Flyer (exclusivo para Carolina)
  const handleCambiarPlantillaFlyer = async (sorteoId, plantillaFlyer) => {
    if (!esCarolina) return;
    try {
      await actualizarPlantillaFlyer(sorteoId, plantillaFlyer);
      setSorteos((prev) =>
        prev.map((s) => (s.id === sorteoId ? { ...s, plantillaFlyer } : s))
      );
      mostrarToast('Estilo de flyer actualizado');
    } catch (err) {
      mostrarToast(err?.message || 'Error al actualizar el estilo del flyer', 'error');
    }
  };

  // Eliminar sorteo
  const handleEliminarSorteo = async (id) => {
    if (eliminando) return;
    setEliminando(true);
    try {
      await eliminarSorteo(id);
      setSorteos((prev) => prev.filter((s) => s.id !== id));
      if (sorteoActivoId === id) setSorteoActivoId(null);
      setConfirmacionEliminar(null);
      mostrarToast('Sorteo eliminado', 'info');
    } catch (err) {
      mostrarToast(err?.message || 'No se pudo eliminar el sorteo', 'error');
    } finally {
      setEliminando(false);
    }
  };

  // Asignar números a participante existente o nuevo
  const handleAsignarNumeros = async (sorteoId, numeros, datos) => {
    try {
      const { participanteCreado, nuevasAsignaciones } = await asignarNumeros({
        sorteoId,
        numeros,
        ...datos,
      });

      setSorteos((prev) =>
        prev.map((s) => {
          if (s.id !== sorteoId) return s;
          return {
            ...s,
            participantes: participanteCreado
              ? [participanteCreado, ...s.participantes]
              : s.participantes,
            numerosAsignados: [...s.numerosAsignados, ...nuevasAsignaciones],
          };
        })
      );

      mostrarToast(`${numeros.length} número(s) asignado(s) como ${datos.estadoPago}`);
    } catch (err) {
      mostrarToast(err?.message || 'Error al asignar los números', 'error');
      throw err;
    }
  };

  // Cambiar estado de pago de un número
  const handleCambiarEstadoPago = async (sorteoId, numero, nuevoEstado) => {
    try {
      const actualizado = await cambiarEstadoPagoNumero(sorteoId, numero, nuevoEstado);
      setSorteos((prev) =>
        prev.map((s) => {
          if (s.id !== sorteoId) return s;
          return {
            ...s,
            numerosAsignados: s.numerosAsignados.map((n) =>
              n.numero === numero ? actualizado : n
            ),
          };
        })
      );
      mostrarToast('Estado de pago actualizado');
    } catch (err) {
      mostrarToast(err?.message || 'Error al actualizar el pago', 'error');
    }
  };

  // Liberar número (eliminar de numeros_asignados)
  const handleLiberarNumero = async (sorteoId, numero) => {
    try {
      await liberarNumero(sorteoId, numero);
      setSorteos((prev) =>
        prev.map((s) => {
          if (s.id !== sorteoId) return s;
          return {
            ...s,
            numerosAsignados: s.numerosAsignados.filter((n) => n.numero !== numero),
          };
        })
      );
      const maxNum = sorteos.find((s) => s.id === sorteoId)?.numeroFin ?? 100;
      mostrarToast(`Número ${String(numero).padStart(maxNum >= 1000 ? 3 : 2, '0')} liberado`, 'info');
    } catch (err) {
      mostrarToast(err?.message || 'Error al liberar el número', 'error');
    }
  };

  // Guardar ganadores de Bolillero o Quiniela
  const handleGuardarGanadores = async ({
    sorteoId,
    modoSorteo,
    ganadores,
    comprobanteLoteriaUrl,
  }) => {
    try {
      await guardarGanadoresSorteo({
        sorteoId,
        modoSorteo,
        ganadores,
        comprobanteLoteriaUrl,
      });

      const mapaGanadores = new Map(ganadores.map((g) => [g.premioId, g]));

      setSorteos((prev) =>
        prev.map((s) => {
          if (s.id !== sorteoId) return s;
          return {
            ...s,
            estado: 'FINALIZADO',
            modoSorteo,
            comprobanteLoteriaUrl:
              comprobanteLoteriaUrl !== undefined
                ? comprobanteLoteriaUrl
                : s.comprobanteLoteriaUrl,
            premios: s.premios.map((p) => {
              const g = mapaGanadores.get(p.id);
              return g
                ? {
                    ...p,
                    numeroGanador: g.numeroGanador,
                    puestoQuiniela: g.puestoQuiniela ?? null,
                  }
                : p;
            }),
          };
        })
      );

      mostrarToast(
        modoSorteo === 'BOLILLERO'
          ? '¡Sorteo realizado con éxito!'
          : 'Resultados oficiales publicados'
      );
    } catch (err) {
      mostrarToast(err?.message || 'No se pudieron guardar los ganadores', 'error');
      throw err;
    }
  };

  // Reiniciar resultados del sorteo
  const handleReiniciarResultados = async (sorteoId) => {
    try {
      await reiniciarResultadosSorteo(sorteoId);
      setSorteos((prev) =>
        prev.map((s) => {
          if (s.id !== sorteoId) return s;
          return {
            ...s,
            estado: 'ACTIVO',
            comprobanteLoteriaUrl: null,
            premios: s.premios.map((p) => ({
              ...p,
              numeroGanador: null,
              puestoQuiniela: null,
            })),
          };
        })
      );
      mostrarToast('Resultado reiniciado');
    } catch (err) {
      mostrarToast(err?.message || 'Error al reiniciar resultados', 'error');
    }
  };

  // Subir captura de Quiniela a Storage
  const handleSubirComprobante = async (organizadorId, sorteoId, file) => {
    return subirComprobanteLoteria(organizadorId, sorteoId, file, isDemo);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-amber-200 p-6 shadow-md text-center">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h1 className="text-lg font-extrabold text-slate-900">
            Falta configurar Supabase
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Completá <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> y{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> en{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">.env.local</code> y reiniciá el
            servidor de desarrollo.
          </p>
        </div>
      </div>
    );
  }

  if (verificandoSesion) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200">
      {/* Banner superior amarillo para Modo Prueba */}
      {isDemo && (
        <div className="bg-amber-400 text-amber-950 px-4 py-2 text-center text-xs sm:text-sm font-bold border-b border-amber-500">
          Modo Prueba — Los datos se reinician diariamente y la subida de capturas está
          deshabilitada
        </div>
      )}

      {/* Toast flotante */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-fade-in">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.tipo === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : toast.tipo === 'info'
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-emerald-600 border-emerald-500 text-white'
            }`}
          >
            {toast.tipo === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.mensaje}</span>
          </div>
        </div>
      )}

      {/* Vista Home o Espacio de Trabajo */}
      {!sorteoActivo ? (
        <VistaHome
          sorteos={sorteos}
          userEmail={user?.email}
          isDemo={isDemo}
          onAbrirSorteo={(id) => {
            setSorteoActivoId(id);
            setTabActiva('GRILLA');
          }}
          onAbrirModalCrear={handleAbrirModalCrear}
          onClonar={handleClonarSorteo}
          onPedirEliminar={(s) => setConfirmacionEliminar(s)}
          onCambiarEstado={handleCambiarEstado}
          onCerrarSesion={handleCerrarSesion}
          cargandoSorteos={cargandoSorteos}
        />
      ) : (
        <EspacioTrabajoSorteo
          sorteo={sorteoActivo}
          organizadorId={user.id}
          isDemo={isDemo}
          esCarolina={esCarolina}
          tabActiva={tabActiva}
          setTabActiva={setTabActiva}
          onVolver={() => setSorteoActivoId(null)}
          onCambiarEstado={handleCambiarEstado}
          onCambiarPlantillaFlyer={handleCambiarPlantillaFlyer}
          onAsignarNumeros={handleAsignarNumeros}
          onCambiarEstadoPago={handleCambiarEstadoPago}
          onLiberarNumero={handleLiberarNumero}
          onGuardarGanadores={handleGuardarGanadores}
          onReiniciarResultados={handleReiniciarResultados}
          onSubirComprobante={handleSubirComprobante}
          mostrarToast={mostrarToast}
        />
      )}

      {/* Modal Crear Sorteo */}
      {modalCrearAbierto && (
        <ModalCrearSorteo
          isDemo={isDemo}
          esCarolina={esCarolina}
          onClose={() => setModalCrearAbierto(false)}
          onCrear={handleCrearSorteo}
        />
      )}

      {/* Modal Confirmación Eliminar */}
      {confirmacionEliminar && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">¿Eliminar este sorteo?</h3>
            <p className="text-sm text-slate-600 mt-2">
              Se borrará permanentemente <strong>{confirmacionEliminar.titulo}</strong> junto con
              todos sus participantes y números asignados.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setConfirmacionEliminar(null)}
                disabled={eliminando}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleEliminarSorteo(confirmacionEliminar.id)}
                disabled={eliminando}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-60 transition cursor-pointer"
              >
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
