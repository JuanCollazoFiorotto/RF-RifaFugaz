import { formatearMoneda, formatearNumero } from './formatters';

export const PLANTILLA_DEFAULT = 'DEFAULT';
export const PLANTILLA_SALAMIN_QUESO = 'SALAMIN_QUESO';
export const SALAMIN_TEMPLATE_PATH = '/templates/flyer-salamin-queso.png';

function cargarImagen(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar la plantilla ${src}`));
    img.src = src;
  });
}

function truncarParaAncho(ctx, texto, maxWidth) {
  if (ctx.measureText(texto).width <= maxWidth) return texto;
  let actual = texto;
  while (actual.length > 1 && ctx.measureText(`${actual}…`).width > maxWidth) {
    actual = actual.slice(0, -1);
  }
  return `${actual}…`;
}

function dibujarGrillaEnCanvas(
  ctx,
  sorteo,
  {
    areaX,
    areaY,
    areaW,
    areaH,
    maxCellH = 96,
    cols10Gap = 10,
    cols5Gap = 18,
    radius = 12,
    borderColor = '#cbd5e1',
    borderWidth = 3,
  }
) {
  const totalNumeros = sorteo.numeroFin - sorteo.numeroInicio + 1;
  const ocupadosSet = new Set((sorteo.numerosAsignados || []).map((n) => n.numero));

  const cols = totalNumeros <= 50 ? 5 : 10;
  const rows = Math.ceil(totalNumeros / cols);
  const gap = cols === 10 ? cols10Gap : cols5Gap;

  const cellW = (areaW - gap * (cols - 1)) / cols;
  const cellH = Math.min(maxCellH, (areaH - gap * (rows - 1)) / rows);

  // Centrar verticalmente la grilla dentro del área
  const realGridH = rows * cellH + (rows - 1) * gap;
  const startY = areaY + (areaH - realGridH) / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < totalNumeros; i++) {
    const num = sorteo.numeroInicio + i;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = areaX + col * (cellW + gap);
    const y = startY + row * (cellH + gap);
    const estaOcupado = ocupadosSet.has(num);

    if (estaOcupado) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, radius);
      ctx.fill();

      // Número atenuado
      ctx.fillStyle = '#64748b';
      ctx.font = `bold ${Math.min(34, Math.floor(cellH * 0.45))}px system-ui, sans-serif`;
      ctx.fillText(formatearNumero(num, sorteo.numeroFin), x + cellW / 2, y + cellH / 2);

      // Línea diagonal de tachado
      const pad = Math.min(12, Math.floor(Math.min(cellW, cellH) * 0.2));
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = cols === 10 ? 3.5 : 4;
      ctx.beginPath();
      ctx.moveTo(x + pad, y + cellH - pad);
      ctx.lineTo(x + cellW - pad, y + pad);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, radius);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.min(36, Math.floor(cellH * 0.48))}px system-ui, sans-serif`;
      ctx.fillText(formatearNumero(num, sorteo.numeroFin), x + cellW / 2, y + cellH / 2);
    }
  }

  return { totalNumeros, ocupadosCount: ocupadosSet.size };
}

function dibujarFlyerDefault(ctx, sorteo) {
  // Fondo limpio
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1080, 1920);

  // Encabezado oscuro
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1080, 470);

  // Franja de acento superior
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, 1080, 16);

  // Etiqueta superior
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GRILLA ACTUALIZADA DE SORTEO', 540, 82);

  // Título principal
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
  const tituloCorto =
    sorteo.titulo.length > 32 ? `${sorteo.titulo.slice(0, 32)}…` : sorteo.titulo;
  ctx.fillText(tituloCorto, 540, 155);

  // Badge de Precio
  ctx.fillStyle = '#10b981';
  const badgeW = 380;
  const badgeH = 68;
  ctx.beginPath();
  ctx.roundRect(540 - badgeW / 2, 185, badgeW, badgeH, 34);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Valor: ${formatearMoneda(sorteo.precioNumero)} c/u`, 540, 231);

  // Lista de Premios (hasta 3 visibles en el flyer)
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  const premiosVisibles = (sorteo.premios || []).slice(0, 3);
  premiosVisibles.forEach((p, idx) => {
    const texto = `${p.orden}º Premio: ${p.descripcion}`;
    const trunc = texto.length > 52 ? `${texto.slice(0, 52)}…` : texto;
    ctx.fillText(trunc, 540, 310 + idx * 46);
  });

  // Referencias de colores
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(220, 505, 36, 36, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Disponible', 272, 532);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(620, 505, 36, 36, 8);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.fillText('Ocupado / Vendido', 672, 532);

  // Dibujo de la Grilla
  const { totalNumeros, ocupadosCount } = dibujarGrillaEnCanvas(ctx, sorteo, {
    areaX: 60,
    areaY: 575,
    areaW: 960,
    areaH: 1090,
    maxCellH: 96,
    cols10Gap: 10,
    cols5Gap: 18,
    radius: 12,
    borderColor: '#cbd5e1',
    borderWidth: 3,
  });

  // Footer con datos de pago y contacto
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 1710, 1080, 210);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  const aliasTexto = sorteo.aliasPago
    ? `Alias: ${sorteo.aliasPago}`
    : 'Consultá por medios de pago';
  ctx.fillText(aliasTexto, 540, 1785);

  ctx.fillStyle = '#334155';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  const wpTexto = sorteo.whatsappContacto
    ? `WhatsApp para reservar: ${sorteo.whatsappContacto}`
    : 'Enviá tu comprobante para confirmar tu número';
  ctx.fillText(wpTexto, 540, 1840);

  const libresCount = totalNumeros - ocupadosCount;
  ctx.fillStyle = '#64748b';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Quedan ${libresCount} de ${totalNumeros} números disponibles`, 540, 1888);
}

function dibujarFlyerSalaminQueso(ctx, sorteo, img) {
  // 1. Fondo completo (1080x1920)
  ctx.drawImage(img, 0, 0, 1080, 1920);

  // Helper de sombra sutil para legibilidad sobre madera
  const activarSombra = () => {
    ctx.shadowColor = 'rgba(15, 10, 5, 0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
  };
  const limpiarSombra = () => {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  };

  // 2. Cartel superior (madera: X ~166..912, Y ~122..405)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  activarSombra();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
  const tituloTexto = truncarParaAncho(ctx, sorteo.titulo, 640);
  ctx.fillText(tituloTexto, 540, 176);
  limpiarSombra();

  // Badge verde con el valor
  ctx.fillStyle = '#10b981';
  const badgeW = 360;
  const badgeH = 52;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.roundRect(540 - badgeW / 2, 198, badgeW, badgeH, 26);
  ctx.fill();
  limpiarSombra();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 27px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Valor: ${formatearMoneda(sorteo.precioNumero)} c/u`, 540, 233);

  // Premios en el cartel superior (hasta 3 visibles)
  activarSombra();
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 23px system-ui, -apple-system, sans-serif';
  const premiosVisibles = (sorteo.premios || []).slice(0, 3);
  premiosVisibles.forEach((p, idx) => {
    const texto = truncarParaAncho(ctx, `${p.orden}º Premio: ${p.descripcion}`, 670);
    ctx.fillText(texto, 540, 290 + idx * 36);
  });
  limpiarSombra();

  // 3. Zona central (tablero claro: X 110..964, Y 778..1574, debajo del broche Y=846)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(265, 854, 28, 28, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Disponible', 303, 876);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(570, 854, 28, 28, 7);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.fillText('Ocupado / Vendido', 608, 876);

  // Grilla dinámica sobre el tablero claro
  const { totalNumeros, ocupadosCount } = dibujarGrillaEnCanvas(ctx, sorteo, {
    areaX: 140,
    areaY: 902,
    areaW: 800,
    areaH: 642,
    maxCellH: 72,
    cols10Gap: 8,
    cols5Gap: 14,
    radius: 10,
    borderColor: '#cbd5e1',
    borderWidth: 2.5,
  });

  // 4. Cartel inferior (madera: X ~258..820, Y ~1625..1785)
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  activarSombra();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px system-ui, -apple-system, sans-serif';
  const aliasTexto = sorteo.aliasPago
    ? `Alias: ${sorteo.aliasPago}`
    : 'Consultá por medios de pago';
  ctx.fillText(truncarParaAncho(ctx, aliasTexto, 520), 540, 1672);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '600 21px system-ui, -apple-system, sans-serif';
  const wpTexto = sorteo.whatsappContacto
    ? `WhatsApp para reservar: ${sorteo.whatsappContacto}`
    : 'Enviá tu comprobante para confirmar tu número';
  ctx.fillText(truncarParaAncho(ctx, wpTexto, 520), 540, 1715);

  const libresCount = totalNumeros - ocupadosCount;
  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    truncarParaAncho(ctx, `Quedan ${libresCount} de ${totalNumeros} números disponibles`, 520),
    540,
    1757
  );
  limpiarSombra();
}

/**
 * Genera un Flyer PNG (1080x1920) en Canvas HTML5 y dispara su descarga directa.
 * Muestra los números libres y tacha los ocupados sin exponer nombres por privacidad.
 */
export async function generarYDescargarFlyerPNG(sorteo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  const plantilla = sorteo.plantillaFlyer || sorteo.plantilla_flyer || PLANTILLA_DEFAULT;
  let usadaFallback = false;

  if (plantilla === PLANTILLA_SALAMIN_QUESO) {
    try {
      const img = await cargarImagen(SALAMIN_TEMPLATE_PATH);
      dibujarFlyerSalaminQueso(ctx, sorteo, img);
    } catch {
      usadaFallback = true;
      dibujarFlyerDefault(ctx, sorteo);
    }
  } else {
    dibujarFlyerDefault(ctx, sorteo);
  }

  // Descarga directa
  const link = document.createElement('a');
  const slug = sorteo.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `flyer-${slug || 'sorteo'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();

  return { usadaFallback };
}

/**
 * Comprime una imagen en cliente usando Canvas para subirla liviana a Supabase Storage.
 */
export function comprimirImagenJpeg(file, maxWidth = 1000, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('No se pudo comprimir la imagen.'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
    };
    img.src = objectUrl;
  });
}
