import { date } from './format';

/** Número entero de 0 a 100, o null si lo escrito no sirve. Es la misma regla en la celda y en el formulario. */
export function parsePercent(text) {
  const clean = String(text).trim();
  const number = Number(clean);
  if (clean === '' || !Number.isFinite(number) || number < 0 || number > 100) return null;
  return Math.round(number);
}

/** Un campo de fecha a medio escribir entrega vacío, así que también cuenta como fecha inválida. */
export function cutoffError(value, min, max) {
  return value && value >= min && value <= max ? '' : `Elige una fecha entre el ${date(min)} y el ${date(max)}.`;
}
