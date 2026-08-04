const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 2,
});

const BRL_COMPACTO = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

const NUM = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

const DATA = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const DATA_CURTA = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

const MES_ANO = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

export const moeda = (v: number) => BRL.format(v ?? 0);
export const moedaCompacta = (v: number) => BRL_COMPACTO.format(v ?? 0);
export const numero = (v: number) => NUM.format(v ?? 0);
export const percentual = (v: number, casas = 1) => `${(v ?? 0).toFixed(casas)}%`;

export const data = (d: Date | string | null | undefined) =>
  d ? DATA.format(new Date(d)) : "—";
export const dataCurta = (d: Date | string) => DATA_CURTA.format(new Date(d));
export const mesAno = (d: Date | string) => MES_ANO.format(new Date(d));

/** Dias entre duas datas (positivo = `b` no futuro). */
export function diasEntre(a: Date | string, b: Date | string) {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** Formata CNPJ/CPF a partir dos dígitos. */
export function documento(valor: string) {
  const d = valor.replace(/\D/g, "");
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14)
    return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return valor;
}

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.at(-1)?.[0] ?? "")).toUpperCase();
}

/** `<input type="date">` exige yyyy-MM-dd. */
export const paraInputDate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toISOString().slice(0, 10) : "";
