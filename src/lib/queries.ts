import "server-only";
import { prisma } from "./prisma";
import { diasEntre } from "./format";

/**
 * Consultas e indicadores derivados.
 *
 * Duas contas concentram quase toda a inteligência do ERP:
 *  • avanço físico  = Σ(peso da etapa × % concluído) / Σ(pesos)   [etapas-folha]
 *  • avanço previsto = quanto do intervalo de cada etapa já passou, mesmo peso
 * O desvio entre os dois é o que classifica a obra como atrasada.
 */

const CATEGORIAS_CUSTO = ["MATERIAL", "MAO_DE_OBRA", "EQUIPAMENTO", "SERVICO", "ADMINISTRATIVO"];

export const STATUS_SOLICITACAO_ABERTA = [
  "AGUARDANDO_APROVACAO",
  "APROVADA",
  "EM_COTACAO",
] as const;

export const STATUS_MEDICAO_PENDENTE = ["RASCUNHO", "ENVIADA"] as const;

export type ResumoObra = {
  id: string;
  codigo: string;
  nome: string;
  status: string;
  cidade: string;
  uf: string;
  cliente: string;
  responsavel: string;
  dataInicio: Date;
  dataPrevistaFim: Date;
  dataFim: Date | null;
  valorContrato: number;
  /** Custo direto + indireto orçado (soma dos itens de orçamento). */
  orcado: number;
  /** Tudo que já foi lançado como a pagar (exceto cancelados). */
  realizado: number;
  /** Parcela do realizado já liquidada. */
  pago: number;
  /** Total medido e aprovado (contas a receber emitidas). */
  faturado: number;
  recebido: number;
  avancoFisico: number;
  avancoPrevisto: number;
  /** Positivo = adiantada; negativo = atrasada (pontos percentuais). */
  desvioFisico: number;
  atrasada: boolean;
  diasRestantes: number;
  comprasPendentes: number;
  medicoesPendentes: number;
  /** Margem projetada: contrato − custo projetado no ritmo atual. */
  custoProjetado: number;
};

/** Avanço previsto de uma etapa na data de referência. */
function previstoDaEtapa(inicio: Date, fim: Date, referencia: Date) {
  const total = fim.getTime() - inicio.getTime();
  if (total <= 0) return referencia >= fim ? 100 : 0;
  const decorrido = referencia.getTime() - inicio.getTime();
  return Math.max(0, Math.min(100, (decorrido / total) * 100));
}

/**
 * Resumo de todas as obras (ou de um subconjunto). Faz 5 consultas agregadas
 * em vez de N+1 por obra.
 */
export async function listarResumoObras(where?: { id?: string }): Promise<ResumoObra[]> {
  const filtro = where?.id ? { id: where.id } : {};

  const [obras, itensOrcamento, etapas, lancamentos, solicitacoes, medicoes] = await Promise.all([
    prisma.obra.findMany({
      where: filtro,
      include: {
        cliente: { select: { nome: true } },
        responsavel: { select: { nome: true } },
      },
      orderBy: [{ status: "asc" }, { dataInicio: "desc" }],
    }),
    prisma.itemOrcamento.findMany({
      where: where?.id ? { obraId: where.id } : undefined,
      select: { obraId: true, quantidade: true, valorUnitario: true },
    }),
    prisma.etapa.findMany({
      where: { parentId: { not: null }, ...(where?.id ? { obraId: where.id } : {}) },
      select: {
        obraId: true,
        pesoFinanceiro: true,
        percentualConcluido: true,
        dataInicio: true,
        dataFim: true,
      },
    }),
    prisma.lancamentoFinanceiro.groupBy({
      by: ["obraId", "tipo", "status"],
      where: { status: { not: "CANCELADO" }, ...(where?.id ? { obraId: where.id } : {}) },
      _sum: { valor: true },
    }),
    prisma.solicitacaoCompra.groupBy({
      by: ["obraId"],
      where: {
        status: { in: [...STATUS_SOLICITACAO_ABERTA] },
        ...(where?.id ? { obraId: where.id } : {}),
      },
      _count: { _all: true },
    }),
    prisma.medicao.groupBy({
      by: ["obraId"],
      where: {
        status: { in: [...STATUS_MEDICAO_PENDENTE] },
        ...(where?.id ? { obraId: where.id } : {}),
      },
      _count: { _all: true },
    }),
  ]);

  const hoje = new Date();

  const orcadoPorObra = new Map<string, number>();
  for (const i of itensOrcamento) {
    orcadoPorObra.set(i.obraId, (orcadoPorObra.get(i.obraId) ?? 0) + i.quantidade * i.valorUnitario);
  }

  const avancoPorObra = new Map<string, { real: number; previsto: number }>();
  const pesos = new Map<string, number>();
  for (const e of etapas) {
    const acc = avancoPorObra.get(e.obraId) ?? { real: 0, previsto: 0 };
    acc.real += e.pesoFinanceiro * e.percentualConcluido;
    acc.previsto += e.pesoFinanceiro * previstoDaEtapa(e.dataInicio, e.dataFim, hoje);
    avancoPorObra.set(e.obraId, acc);
    pesos.set(e.obraId, (pesos.get(e.obraId) ?? 0) + e.pesoFinanceiro);
  }

  const fin = new Map<string, { realizado: number; pago: number; faturado: number; recebido: number }>();
  for (const l of lancamentos) {
    const acc = fin.get(l.obraId) ?? { realizado: 0, pago: 0, faturado: 0, recebido: 0 };
    const v = l._sum.valor ?? 0;
    if (l.tipo === "PAGAR") {
      acc.realizado += v;
      if (l.status === "PAGO") acc.pago += v;
    } else {
      acc.faturado += v;
      if (l.status === "PAGO") acc.recebido += v;
    }
    fin.set(l.obraId, acc);
  }

  const comprasPend = new Map(solicitacoes.map((s) => [s.obraId, s._count._all]));
  const medicoesPend = new Map(medicoes.map((m) => [m.obraId, m._count._all]));

  return obras.map((o) => {
    const peso = pesos.get(o.id) || 1;
    const av = avancoPorObra.get(o.id) ?? { real: 0, previsto: 0 };
    const avancoFisico = o.status === "CONCLUIDA" ? 100 : av.real / peso;
    const avancoPrevisto = o.status === "CONCLUIDA" ? 100 : av.previsto / peso;
    const f = fin.get(o.id) ?? { realizado: 0, pago: 0, faturado: 0, recebido: 0 };
    const desvioFisico = avancoFisico - avancoPrevisto;

    return {
      id: o.id,
      codigo: o.codigo,
      nome: o.nome,
      status: o.status,
      cidade: o.cidade,
      uf: o.uf,
      cliente: o.cliente.nome,
      responsavel: o.responsavel.nome,
      dataInicio: o.dataInicio,
      dataPrevistaFim: o.dataPrevistaFim,
      dataFim: o.dataFim,
      valorContrato: o.valorContrato,
      orcado: orcadoPorObra.get(o.id) ?? 0,
      realizado: f.realizado,
      pago: f.pago,
      faturado: f.faturado,
      recebido: f.recebido,
      avancoFisico,
      avancoPrevisto,
      desvioFisico,
      atrasada: o.status === "EXECUCAO" && desvioFisico < -5,
      diasRestantes: diasEntre(hoje, o.dataPrevistaFim),
      comprasPendentes: comprasPend.get(o.id) ?? 0,
      medicoesPendentes: medicoesPend.get(o.id) ?? 0,
      custoProjetado: avancoFisico > 3 ? (f.realizado / avancoFisico) * 100 : (orcadoPorObra.get(o.id) ?? 0),
    };
  });
}

export async function resumoDaObra(obraId: string) {
  const [resumo] = await listarResumoObras({ id: obraId });
  return resumo ?? null;
}

/** Orçado × realizado por categoria. Impostos aparecem como "não orçado". */
export async function orcadoVsRealizado(obraId?: string) {
  const [itens, lancamentos] = await Promise.all([
    prisma.itemOrcamento.findMany({
      where: obraId ? { obraId } : undefined,
      select: { categoria: true, quantidade: true, valorUnitario: true },
    }),
    prisma.lancamentoFinanceiro.groupBy({
      by: ["categoria"],
      where: { tipo: "PAGAR", status: { not: "CANCELADO" }, ...(obraId ? { obraId } : {}) },
      _sum: { valor: true },
    }),
  ]);

  const orcado = new Map<string, number>();
  for (const i of itens) {
    orcado.set(i.categoria, (orcado.get(i.categoria) ?? 0) + i.quantidade * i.valorUnitario);
  }
  const realizado = new Map(lancamentos.map((l) => [l.categoria, l._sum.valor ?? 0]));

  const categorias = [...new Set([...CATEGORIAS_CUSTO, ...orcado.keys(), ...realizado.keys()])];

  return categorias
    .map((categoria) => {
      const o = orcado.get(categoria) ?? 0;
      const r = realizado.get(categoria) ?? 0;
      return {
        categoria,
        orcado: o,
        realizado: r,
        saldo: o - r,
        consumo: o > 0 ? (r / o) * 100 : null,
      };
    })
    .filter((l) => l.orcado > 0 || l.realizado > 0)
    .sort((a, b) => b.orcado - a.orcado);
}

/** Série mensal de desembolso e recebimento — base do fluxo de caixa. */
export async function fluxoMensal(obraId?: string, meses = 12) {
  const inicio = new Date();
  inicio.setUTCDate(1);
  inicio.setUTCHours(0, 0, 0, 0);
  inicio.setUTCMonth(inicio.getUTCMonth() - (meses - 1));

  const lancamentos = await prisma.lancamentoFinanceiro.findMany({
    where: {
      status: { not: "CANCELADO" },
      dataVencimento: { gte: inicio },
      ...(obraId ? { obraId } : {}),
    },
    select: { tipo: true, valor: true, dataVencimento: true },
    orderBy: { dataVencimento: "asc" },
  });

  const balde = new Map<string, { mes: string; entradas: number; saidas: number }>();
  for (let i = 0; i < meses + 3; i++) {
    const d = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + i, 1));
    balde.set(d.toISOString().slice(0, 7), { mes: d.toISOString().slice(0, 7), entradas: 0, saidas: 0 });
  }

  for (const l of lancamentos) {
    const chave = l.dataVencimento.toISOString().slice(0, 7);
    const b = balde.get(chave);
    if (!b) continue;
    if (l.tipo === "RECEBER") b.entradas += l.valor;
    else b.saidas += l.valor;
  }

  let acumulado = 0;
  return [...balde.values()]
    .filter((b) => b.entradas > 0 || b.saidas > 0)
    .map((b) => {
      acumulado += b.entradas - b.saidas;
      return { ...b, saldo: b.entradas - b.saidas, acumulado };
    });
}

/**
 * Curva S: avanço físico × financeiro acumulado, mês a mês, a partir das
 * medições aprovadas/enviadas da obra.
 */
export async function curvaS(obraId: string) {
  const [obra, medicoes] = await Promise.all([
    prisma.obra.findUnique({
      where: { id: obraId },
      select: { dataInicio: true, dataPrevistaFim: true, valorContrato: true },
    }),
    prisma.medicao.findMany({
      where: { obraId, status: { not: "REPROVADA" } },
      select: { numero: true, periodoFim: true, percentualAcumulado: true, valorMedido: true },
      orderBy: { numero: "asc" },
    }),
  ]);
  if (!obra) return [];

  const total = obra.dataPrevistaFim.getTime() - obra.dataInicio.getTime();
  let acumuladoFinanceiro = 0;

  return medicoes.map((m) => {
    acumuladoFinanceiro += m.valorMedido;
    const decorrido = m.periodoFim.getTime() - obra.dataInicio.getTime();
    return {
      rotulo: `M${m.numero}`,
      periodo: m.periodoFim,
      previsto: Math.max(0, Math.min(100, (decorrido / total) * 100)),
      fisico: m.percentualAcumulado,
      financeiro: (acumuladoFinanceiro / obra.valorContrato) * 100,
    };
  });
}

/** Contadores globais do painel. */
export async function indicadoresGerais() {
  const obras = await listarResumoObras();
  const ativas = obras.filter((o) => o.status === "EXECUCAO");

  const [aPagarVencido, aReceberVencido, aPagar30] = await Promise.all([
    prisma.lancamentoFinanceiro.aggregate({
      where: { tipo: "PAGAR", status: "ATRASADO" },
      _sum: { valor: true },
      _count: { _all: true },
    }),
    prisma.lancamentoFinanceiro.aggregate({
      where: { tipo: "RECEBER", status: "ATRASADO" },
      _sum: { valor: true },
      _count: { _all: true },
    }),
    prisma.lancamentoFinanceiro.aggregate({
      where: {
        tipo: "PAGAR",
        status: "PENDENTE",
        dataVencimento: { lte: new Date(Date.now() + 30 * 86_400_000) },
      },
      _sum: { valor: true },
    }),
  ]);

  const orcado = ativas.reduce((s, o) => s + o.orcado, 0);
  const realizado = ativas.reduce((s, o) => s + o.realizado, 0);

  return {
    obras,
    ativas: ativas.length,
    atrasadas: obras.filter((o) => o.atrasada).length,
    concluidas: obras.filter((o) => o.status === "CONCLUIDA").length,
    carteira: obras
      .filter((o) => o.status !== "CANCELADA")
      .reduce((s, o) => s + o.valorContrato, 0),
    orcado,
    realizado,
    consumoOrcamento: orcado > 0 ? (realizado / orcado) * 100 : 0,
    comprasPendentes: obras.reduce((s, o) => s + o.comprasPendentes, 0),
    medicoesPendentes: obras.reduce((s, o) => s + o.medicoesPendentes, 0),
    aPagarVencido: aPagarVencido._sum.valor ?? 0,
    aPagarVencidoQtd: aPagarVencido._count._all,
    aReceberVencido: aReceberVencido._sum.valor ?? 0,
    aReceberVencidoQtd: aReceberVencido._count._all,
    aPagar30: aPagar30._sum.valor ?? 0,
  };
}
