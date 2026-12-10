export const formatearMoneda = (monto) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(monto || 0);

export const formatearNumero = (num, maxNum) => {
  const n = Number(num);
  const max = Number(maxNum);
  if (max >= 1000) return String(n).padStart(3, '0');
  if (max >= 100) return String(n).padStart(2, '0');
  return String(n).padStart(2, '0');
};

// Aleatoriedad criptográfica segura para el Bolillero
export const obtenerIndiceAleatorioSeguro = (max) => {
  if (max <= 0) return 0;
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return array[0] % max;
};
