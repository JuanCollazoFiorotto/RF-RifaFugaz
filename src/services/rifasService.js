import { supabase } from '../lib/supabase';
import { comprimirImagenJpeg } from '../utils/flyerCanvas';

export const BUCKET_COMPROBANTES = 'comprobantes-loteria';

export function mapearSorteoDesdeDB(row) {
  const premios = [...(row.premios || [])]
    .sort((a, b) => a.orden - b.orden)
    .map((p) => ({
      id: p.id,
      sorteoId: p.sorteo_id,
      orden: p.orden,
      descripcion: p.descripcion,
      numeroGanador: p.numero_ganador,
      puestoQuiniela: p.puesto_quiniela,
    }));

  const participantes = [...(row.participantes || [])]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) => ({
      id: p.id,
      sorteoId: p.sorteo_id,
      nombre: p.nombre,
      telefono: p.telefono || '',
      notas: p.notas || '',
      createdAt: p.created_at,
    }));

  const numerosAsignados = [...(row.numeros_asignados || [])].map((n) => ({
    id: n.id,
    sorteoId: n.sorteo_id,
    participanteId: n.participante_id,
    numero: n.numero,
    estadoPago: n.estado_pago,
    updatedAt: n.updated_at,
  }));

  return {
    id: row.id,
    organizadorId: row.organizador_id,
    titulo: row.titulo,
    descripcion: row.descripcion || '',
    precioNumero: Number(row.precio_numero) || 0,
    numeroInicio: Number(row.numero_inicio),
    numeroFin: Number(row.numero_fin),
    aliasPago: row.alias_pago || '',
    whatsappContacto: row.whatsapp_contacto || '',
    modoSorteo: row.modo_sorteo || 'QUINIELA',
    estado: row.estado || 'ACTIVO',
    plantillaFlyer: row.plantilla_flyer || 'DEFAULT',
    comprobanteLoteriaUrl: row.comprobante_loteria_url || null,
    createdAt: row.created_at,
    premios,
    participantes,
    numerosAsignados,
  };
}

export async function obtenerSorteos(organizadorId) {
  const { data, error } = await supabase
    .from('sorteos')
    .select(
      `
      *,
      premios (*),
      participantes (*),
      numeros_asignados (*)
    `
    )
    .eq('organizador_id', organizadorId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapearSorteoDesdeDB);
}

export async function crearSorteo(organizadorId, payload) {
  const { data: sorteoCreado, error: errorSorteo } = await supabase
    .from('sorteos')
    .insert({
      organizador_id: organizadorId,
      titulo: payload.titulo,
      descripcion: payload.descripcion || null,
      precio_numero: payload.precioNumero,
      numero_inicio: payload.numeroInicio,
      numero_fin: payload.numeroFin,
      alias_pago: payload.aliasPago || null,
      whatsapp_contacto: payload.whatsappContacto || null,
      modo_sorteo: payload.modoSorteo || 'QUINIELA',
      estado: 'ACTIVO',
      plantilla_flyer: payload.plantillaFlyer || 'DEFAULT',
      comprobante_loteria_url: null,
    })
    .select()
    .single();

  if (errorSorteo) throw errorSorteo;

  const premiosRows = payload.premios.map((p) => ({
    sorteo_id: sorteoCreado.id,
    orden: p.orden,
    descripcion: p.descripcion,
    numero_ganador: null,
    puesto_quiniela: null,
  }));

  const { data: premiosCreados, error: errorPremios } = await supabase
    .from('premios')
    .insert(premiosRows)
    .select();

  if (errorPremios) throw errorPremios;

  return mapearSorteoDesdeDB({
    ...sorteoCreado,
    premios: premiosCreados || [],
    participantes: [],
    numeros_asignados: [],
  });
}

export async function clonarSorteo(organizadorId, sorteo) {
  return crearSorteo(organizadorId, {
    titulo: `${sorteo.titulo} (Copia)`,
    descripcion: sorteo.descripcion,
    precioNumero: sorteo.precioNumero,
    numeroInicio: sorteo.numeroInicio,
    numeroFin: sorteo.numeroFin,
    aliasPago: sorteo.aliasPago,
    whatsappContacto: sorteo.whatsappContacto,
    plantillaFlyer: sorteo.plantillaFlyer || 'DEFAULT',
    premios: sorteo.premios.map((p) => ({
      orden: p.orden,
      descripcion: p.descripcion,
    })),
  });
}

export async function actualizarEstadoSorteo(sorteoId, nuevoEstado) {
  const { data, error } = await supabase
    .from('sorteos')
    .update({ estado: nuevoEstado })
    .eq('id', sorteoId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function actualizarPlantillaFlyer(sorteoId, plantillaFlyer) {
  const { data, error } = await supabase
    .from('sorteos')
    .update({ plantilla_flyer: plantillaFlyer })
    .eq('id', sorteoId)
    .select('id, plantilla_flyer')
    .single();

  if (error) throw error;
  return data;
}

export async function eliminarSorteo(sorteoId) {
  const { error: errNums } = await supabase
    .from('numeros_asignados')
    .delete()
    .eq('sorteo_id', sorteoId);
  if (errNums) throw errNums;

  const { error: errPart } = await supabase
    .from('participantes')
    .delete()
    .eq('sorteo_id', sorteoId);
  if (errPart) throw errPart;

  const { error: errPrem } = await supabase.from('premios').delete().eq('sorteo_id', sorteoId);
  if (errPrem) throw errPrem;

  const { error } = await supabase.from('sorteos').delete().eq('id', sorteoId);
  if (error) throw error;
}

export async function asignarNumeros({
  sorteoId,
  numeros,
  participanteId,
  nuevoNombre,
  nuevoTelefono,
  nuevoNotas,
  estadoPago,
}) {
  let participanteCreado = null;
  let idFinal = participanteId;

  if (!idFinal) {
    const { data: pData, error: pError } = await supabase
      .from('participantes')
      .insert({
        sorteo_id: sorteoId,
        nombre: nuevoNombre.trim(),
        telefono: nuevoTelefono ? nuevoTelefono.replace(/\D/g, '') : null,
        notas: nuevoNotas ? nuevoNotas.trim() : null,
      })
      .select()
      .single();

    if (pError) throw pError;

    idFinal = pData.id;
    participanteCreado = {
      id: pData.id,
      sorteoId: pData.sorteo_id,
      nombre: pData.nombre,
      telefono: pData.telefono || '',
      notas: pData.notas || '',
      createdAt: pData.created_at,
    };
  }

  const ahora = new Date().toISOString();
  const rows = numeros.map((numero) => ({
    sorteo_id: sorteoId,
    participante_id: idFinal,
    numero,
    estado_pago: estadoPago,
    updated_at: ahora,
  }));

  const { data: numsData, error: numsError } = await supabase
    .from('numeros_asignados')
    .insert(rows)
    .select();

  if (numsError) throw numsError;

  const nuevasAsignaciones = (numsData || []).map((n) => ({
    id: n.id,
    sorteoId: n.sorteo_id,
    participanteId: n.participante_id,
    numero: n.numero,
    estadoPago: n.estado_pago,
    updatedAt: n.updated_at,
  }));

  return { participanteCreado, nuevasAsignaciones };
}

export async function cambiarEstadoPagoNumero(sorteoId, numero, nuevoEstado) {
  const ahora = new Date().toISOString();
  const { data, error } = await supabase
    .from('numeros_asignados')
    .update({ estado_pago: nuevoEstado, updated_at: ahora })
    .eq('sorteo_id', sorteoId)
    .eq('numero', numero)
    .select()
    .single();

  if (error) throw error;
  return {
    id: data.id,
    sorteoId: data.sorteo_id,
    participanteId: data.participante_id,
    numero: data.numero,
    estadoPago: data.estado_pago,
    updatedAt: data.updated_at,
  };
}

export async function liberarNumero(sorteoId, numero) {
  const { error } = await supabase
    .from('numeros_asignados')
    .delete()
    .eq('sorteo_id', sorteoId)
    .eq('numero', numero);

  if (error) throw error;
}

export async function guardarGanadoresSorteo({
  sorteoId,
  modoSorteo,
  ganadores,
  comprobanteLoteriaUrl = null,
}) {
  // Actualizar cada premio con su número ganador y puesto (si es Quiniela)
  for (const g of ganadores) {
    const { error: errPremio } = await supabase
      .from('premios')
      .update({
        numero_ganador: g.numeroGanador,
        puesto_quiniela: g.puestoQuiniela ?? null,
      })
      .eq('id', g.premioId);

    if (errPremio) throw errPremio;
  }

  const updateData = {
    estado: 'FINALIZADO',
    modo_sorteo: modoSorteo,
  };
  if (comprobanteLoteriaUrl !== undefined) {
    updateData.comprobante_loteria_url = comprobanteLoteriaUrl;
  }

  const { error: errSorteo } = await supabase
    .from('sorteos')
    .update(updateData)
    .eq('id', sorteoId);

  if (errSorteo) throw errSorteo;
}

export async function reiniciarResultadosSorteo(sorteoId) {
  const { error: errPremios } = await supabase
    .from('premios')
    .update({
      numero_ganador: null,
      puesto_quiniela: null,
    })
    .eq('sorteo_id', sorteoId);

  if (errPremios) throw errPremios;

  const { error: errSorteo } = await supabase
    .from('sorteos')
    .update({
      estado: 'ACTIVO',
      comprobante_loteria_url: null,
    })
    .eq('id', sorteoId);

  if (errSorteo) throw errSorteo;
}

export async function subirComprobanteLoteria(organizadorId, sorteoId, file, isDemo) {
  if (isDemo) {
    throw new Error('La subida de capturas está deshabilitada en el Modo Prueba.');
  }

  const blob = await comprimirImagenJpeg(file, 1000, 0.75);
  const path = `${organizadorId}/${sorteoId}-${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_COMPROBANTES)
    .upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(BUCKET_COMPROBANTES).getPublicUrl(path);
  return data.publicUrl;
}
