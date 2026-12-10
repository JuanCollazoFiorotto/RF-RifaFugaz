import { formatearMoneda, formatearNumero } from './formatters';

/**
 * Genera un Flyer PNG (1080x1920) en Canvas HTML5 y dispara su descarga directa.
 * Muestra los números libres y tacha los ocupados sin exponer nombres por privacidad.
 */
export function generarYDescargarFlyerPNG(sorteo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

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
  const totalNumeros = sorteo.numeroFin - sorteo.numeroInicio + 1;
  const ocupadosSet = new Set((sorteo.numerosAsignados || []).map((n) => n.numero));

  const cols = totalNumeros <= 50 ? 5 : 10;
  const rows = Math.ceil(totalNumeros / cols);

  const areaX = 60;
  const areaY = 575;
  const areaW = 960;
  const areaH = 1090;
  const gap = cols === 10 ? 10 : 18;

  const cellW = (areaW - gap * (cols - 1)) / cols;
  const cellH = Math.min(96, (areaH - gap * (rows - 1)) / rows);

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
      ctx.roundRect(x, y, cellW, cellH, 12);
      ctx.fill();

      // Número atenuado
      ctx.fillStyle = '#64748b';
      ctx.font = `bold ${Math.min(34, Math.floor(cellH * 0.45))}px system-ui, sans-serif`;
      ctx.fillText(formatearNumero(num, sorteo.numeroFin), x + cellW / 2, y + cellH / 2);

      // Línea diagonal de tachado
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + cellH - 12);
      ctx.lineTo(x + cellW - 12, y + 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.min(36, Math.floor(cellH * 0.48))}px system-ui, sans-serif`;
      ctx.fillText(formatearNumero(num, sorteo.numeroFin), x + cellW / 2, y + cellH / 2);
    }
  }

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

  const libresCount = totalNumeros - ocupadosSet.size;
  ctx.fillStyle = '#64748b';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Quedan ${libresCount} de ${totalNumeros} números disponibles`, 540, 1888);

  // Descarga directa
  const link = document.createElement('a');
  const slug = sorteo.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `flyer-${slug || 'sorteo'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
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
