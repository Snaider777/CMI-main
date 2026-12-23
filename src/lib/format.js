const locale = 'es-SV';
const dateOnly = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const monthOnly = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const stamp = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const percent = (value) => (value === null || value === undefined ? 'Sin datos' : `${Math.round(value)}%`);
/** Un decimal como máximo, para proporciones chicas. */
export const share = (value) => `${Number(value.toFixed(1))}%`;
export const date = (iso) => dateOnly.format(new Date(`${iso}T00:00:00Z`));
export const dateTime = (iso) => stamp.format(new Date(iso));
export const month = (ym) => monthOnly.format(new Date(`${ym}-01T00:00:00Z`)).replace('.', '');
export const monthYear = (ym) => monthLong.format(new Date(`${ym}-01T00:00:00Z`));
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** "vence en 12 días" o "venció hace 15 días", siempre contra la fecha de corte. */
export function dueText(days) {
  if (days === 0) return 'Vence en la fecha de corte';
  if (days < 0) return `Venció hace ${plural(-days, 'día', 'días')}`;
  return `Vence en ${plural(days, 'día', 'días')}`;
}

export function initials(name) {
  const words = name.split(/\s+/).filter((w) => w.length > 3 || /^[A-ZÁÉÍÓÚ]{2,}$/.test(w));
  return (words.length > 1 ? words[0][0] + words.at(-1)[0] : name.slice(0, 2)).toUpperCase();
}

const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Busca sin importar mayúsculas ni tildes, y exige todas las palabras. */
export const matches = (text, query) => {
  const base = fold(text);
  return fold(query).split(/\s+/).filter(Boolean).every((word) => base.includes(word));
};
