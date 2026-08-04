/**
 * Valores de domínio do ERP.
 *
 * O SQLite não suporta `enum` no Prisma, então o schema guarda `String`.
 * Este arquivo é a fonte da verdade: valores válidos, rótulos em pt-BR e
 * as cores usadas nos badges da interface.
 */

export type Opcao<T extends string> = {
  valor: T;
  label: string;
  tom: Tom;
};

/** Tons semânticos do design system (ver globals.css). */
export type Tom = "neutro" | "info" | "sucesso" | "alerta" | "perigo" | "destaque";

function catalogo<T extends string>(itens: readonly Opcao<T>[]) {
  const porValor = new Map(itens.map((i) => [i.valor, i]));
  return {
    itens,
    valores: itens.map((i) => i.valor) as T[],
    label: (v: string) => porValor.get(v as T)?.label ?? v,
    tom: (v: string) => porValor.get(v as T)?.tom ?? ("neutro" as Tom),
  };
}

// ── Acesso ───────────────────────────────────────────────────

export type Perfil = "ADMIN" | "ENGENHEIRO" | "COMPRADOR" | "FINANCEIRO" | "VISUALIZADOR";

export const PERFIS = catalogo<Perfil>([
  { valor: "ADMIN", label: "Administrador", tom: "destaque" },
  { valor: "ENGENHEIRO", label: "Engenheiro", tom: "info" },
  { valor: "COMPRADOR", label: "Comprador", tom: "alerta" },
  { valor: "FINANCEIRO", label: "Financeiro", tom: "sucesso" },
  { valor: "VISUALIZADOR", label: "Visualizador", tom: "neutro" },
]);

/** Módulos que cada perfil pode gravar. `*` = tudo. */
export const PERMISSOES: Record<Perfil, readonly string[]> = {
  ADMIN: ["*"],
  ENGENHEIRO: ["obras", "cronograma", "orcamento", "diario", "medicoes", "estoque", "compras"],
  COMPRADOR: ["compras", "estoque"],
  FINANCEIRO: ["financeiro", "medicoes"],
  VISUALIZADOR: [],
};

export function podeEditar(perfil: string, modulo: string) {
  const permitidos = PERMISSOES[perfil as Perfil] ?? [];
  return permitidos.includes("*") || permitidos.includes(modulo);
}

// ── Obra ─────────────────────────────────────────────────────

export type StatusObra = "PLANEJAMENTO" | "EXECUCAO" | "PARALISADA" | "CONCLUIDA" | "CANCELADA";

export const STATUS_OBRA = catalogo<StatusObra>([
  { valor: "PLANEJAMENTO", label: "Planejamento", tom: "info" },
  { valor: "EXECUCAO", label: "Em execução", tom: "sucesso" },
  { valor: "PARALISADA", label: "Paralisada", tom: "alerta" },
  { valor: "CONCLUIDA", label: "Concluída", tom: "neutro" },
  { valor: "CANCELADA", label: "Cancelada", tom: "perigo" },
]);

// ── Orçamento / custos ───────────────────────────────────────

export type Categoria =
  | "MATERIAL"
  | "MAO_DE_OBRA"
  | "EQUIPAMENTO"
  | "SERVICO"
  | "ADMINISTRATIVO";

export const CATEGORIAS = catalogo<Categoria>([
  { valor: "MATERIAL", label: "Material", tom: "info" },
  { valor: "MAO_DE_OBRA", label: "Mão de obra", tom: "destaque" },
  { valor: "EQUIPAMENTO", label: "Equipamento", tom: "alerta" },
  { valor: "SERVICO", label: "Serviço", tom: "sucesso" },
  { valor: "ADMINISTRATIVO", label: "Administrativo", tom: "neutro" },
]);

export type CategoriaLancamento = Categoria | "IMPOSTO" | "MEDICAO";

export const CATEGORIAS_LANCAMENTO = catalogo<CategoriaLancamento>([
  ...CATEGORIAS.itens,
  { valor: "IMPOSTO", label: "Imposto", tom: "perigo" },
  { valor: "MEDICAO", label: "Medição", tom: "sucesso" },
]);

// ── Compras ──────────────────────────────────────────────────

export type StatusSolicitacao =
  | "RASCUNHO"
  | "AGUARDANDO_APROVACAO"
  | "APROVADA"
  | "REPROVADA"
  | "EM_COTACAO"
  | "PEDIDO_EMITIDO"
  | "CANCELADA";

export const STATUS_SOLICITACAO = catalogo<StatusSolicitacao>([
  { valor: "RASCUNHO", label: "Rascunho", tom: "neutro" },
  { valor: "AGUARDANDO_APROVACAO", label: "Aguardando aprovação", tom: "alerta" },
  { valor: "APROVADA", label: "Aprovada", tom: "info" },
  { valor: "REPROVADA", label: "Reprovada", tom: "perigo" },
  { valor: "EM_COTACAO", label: "Em cotação", tom: "destaque" },
  { valor: "PEDIDO_EMITIDO", label: "Pedido emitido", tom: "sucesso" },
  { valor: "CANCELADA", label: "Cancelada", tom: "perigo" },
]);

/** Etapas do fluxo de compra, na ordem em que aparecem na timeline. */
export const FLUXO_COMPRA: StatusSolicitacao[] = [
  "RASCUNHO",
  "AGUARDANDO_APROVACAO",
  "APROVADA",
  "EM_COTACAO",
  "PEDIDO_EMITIDO",
];

/** Transições permitidas — o workflow de compras é validado por aqui. */
export const TRANSICOES_SOLICITACAO: Record<StatusSolicitacao, StatusSolicitacao[]> = {
  RASCUNHO: ["AGUARDANDO_APROVACAO", "CANCELADA"],
  AGUARDANDO_APROVACAO: ["APROVADA", "REPROVADA", "CANCELADA"],
  APROVADA: ["EM_COTACAO", "CANCELADA"],
  REPROVADA: ["RASCUNHO"],
  EM_COTACAO: ["PEDIDO_EMITIDO", "CANCELADA"],
  PEDIDO_EMITIDO: [],
  CANCELADA: [],
};

export type Prioridade = "BAIXA" | "NORMAL" | "ALTA" | "URGENTE";

export const PRIORIDADES = catalogo<Prioridade>([
  { valor: "BAIXA", label: "Baixa", tom: "neutro" },
  { valor: "NORMAL", label: "Normal", tom: "info" },
  { valor: "ALTA", label: "Alta", tom: "alerta" },
  { valor: "URGENTE", label: "Urgente", tom: "perigo" },
]);

export type StatusPedido = "EMITIDO" | "PARCIAL" | "RECEBIDO" | "CANCELADO";

export const STATUS_PEDIDO = catalogo<StatusPedido>([
  { valor: "EMITIDO", label: "Emitido", tom: "info" },
  { valor: "PARCIAL", label: "Recebido parcial", tom: "alerta" },
  { valor: "RECEBIDO", label: "Recebido", tom: "sucesso" },
  { valor: "CANCELADO", label: "Cancelado", tom: "perigo" },
]);

// ── Estoque ──────────────────────────────────────────────────

export type TipoMovimentacao = "ENTRADA" | "SAIDA" | "AJUSTE" | "DEVOLUCAO";

export const TIPOS_MOVIMENTACAO = catalogo<TipoMovimentacao>([
  { valor: "ENTRADA", label: "Entrada", tom: "sucesso" },
  { valor: "SAIDA", label: "Saída", tom: "alerta" },
  { valor: "AJUSTE", label: "Ajuste", tom: "neutro" },
  { valor: "DEVOLUCAO", label: "Devolução", tom: "info" },
]);

// ── Financeiro ───────────────────────────────────────────────

export type TipoLancamento = "PAGAR" | "RECEBER";

export const TIPOS_LANCAMENTO = catalogo<TipoLancamento>([
  { valor: "PAGAR", label: "A pagar", tom: "perigo" },
  { valor: "RECEBER", label: "A receber", tom: "sucesso" },
]);

export type StatusLancamento = "PENDENTE" | "PAGO" | "ATRASADO" | "CANCELADO";

export const STATUS_LANCAMENTO = catalogo<StatusLancamento>([
  { valor: "PENDENTE", label: "Pendente", tom: "alerta" },
  { valor: "PAGO", label: "Liquidado", tom: "sucesso" },
  { valor: "ATRASADO", label: "Atrasado", tom: "perigo" },
  { valor: "CANCELADO", label: "Cancelado", tom: "neutro" },
]);

export const FORMAS_PAGAMENTO = catalogo([
  { valor: "PIX", label: "PIX", tom: "info" },
  { valor: "BOLETO", label: "Boleto", tom: "neutro" },
  { valor: "TRANSFERENCIA", label: "Transferência", tom: "neutro" },
  { valor: "CARTAO", label: "Cartão", tom: "neutro" },
  { valor: "DINHEIRO", label: "Dinheiro", tom: "neutro" },
] as const);

// ── Medições ─────────────────────────────────────────────────

export type StatusMedicao = "RASCUNHO" | "ENVIADA" | "APROVADA" | "REPROVADA";

export const STATUS_MEDICAO = catalogo<StatusMedicao>([
  { valor: "RASCUNHO", label: "Rascunho", tom: "neutro" },
  { valor: "ENVIADA", label: "Enviada ao cliente", tom: "info" },
  { valor: "APROVADA", label: "Aprovada", tom: "sucesso" },
  { valor: "REPROVADA", label: "Reprovada", tom: "perigo" },
]);

// ── Diário de obra ───────────────────────────────────────────

export const CLIMAS = catalogo([
  { valor: "BOM", label: "Bom", tom: "sucesso" },
  { valor: "NUBLADO", label: "Nublado", tom: "neutro" },
  { valor: "CHUVOSO", label: "Chuvoso", tom: "alerta" },
  { valor: "IMPRATICAVEL", label: "Impraticável", tom: "perigo" },
] as const);

export const CONDICOES_TRABALHO = catalogo([
  { valor: "PRATICAVEL", label: "Praticável", tom: "sucesso" },
  { valor: "PARCIAL", label: "Parcialmente praticável", tom: "alerta" },
  { valor: "IMPRATICAVEL", label: "Impraticável", tom: "perigo" },
] as const);
