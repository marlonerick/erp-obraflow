import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { sessaoAtual } from "@/lib/auth";
import { podeEditar, STATUS_OBRA } from "@/lib/domain";
import { resumoDaObra, STATUS_MEDICAO_PENDENTE, STATUS_SOLICITACAO_ABERTA } from "@/lib/queries";
import { data, moeda, moedaCompacta, numero, percentual } from "@/lib/format";
import { Abas } from "@/components/abas";
import { Badge, BadgeDominio, Barra } from "@/components/ui";

export default async function LayoutObra({ children, params }: LayoutProps<"/obras/[id]">) {
  const { id } = await params;

  const [resumo, contagens, sessao] = await Promise.all([
    resumoDaObra(id),
    Promise.all([
      prisma.solicitacaoCompra.count({
        where: { obraId: id, status: { in: [...STATUS_SOLICITACAO_ABERTA] } },
      }),
      prisma.medicao.count({ where: { obraId: id, status: { in: [...STATUS_MEDICAO_PENDENTE] } } }),
      prisma.lancamentoFinanceiro.count({ where: { obraId: id, status: "ATRASADO" } }),
    ]),
    sessaoAtual(),
  ]);

  if (!resumo) notFound();
  const [comprasAbertas, medicoesPendentes, titulosVencidos] = contagens;

  const abas = [
    { href: `/obras/${id}` as Route, rotulo: "Resumo" },
    { href: `/obras/${id}/cronograma` as Route, rotulo: "Cronograma" },
    { href: `/obras/${id}/orcamento` as Route, rotulo: "Orçamento" },
    { href: `/obras/${id}/compras` as Route, rotulo: "Compras", contador: comprasAbertas },
    { href: `/obras/${id}/financeiro` as Route, rotulo: "Financeiro", contador: titulosVencidos },
  ];

  const consumo = resumo.orcado > 0 ? (resumo.realizado / resumo.orcado) * 100 : 0;

  return (
    <>
      <Link
        href="/obras"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-texto-suave transition-colors hover:text-acento"
      >
        <ArrowLeft className="size-3.5" />
        Voltar para obras
      </Link>

      <header className="cartao mb-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-texto-fraco">{resumo.codigo}</span>
              <BadgeDominio catalogo={STATUS_OBRA} valor={resumo.status} />
              {resumo.atrasada && <Badge tom="perigo">Atrasada</Badge>}
              {medicoesPendentes > 0 && (
                <Badge tom="info">
                  {medicoesPendentes} {medicoesPendentes > 1 ? "medições pendentes" : "medição pendente"}
                </Badge>
              )}
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-texto">{resumo.nome}</h1>
            <p className="mt-1 text-sm text-texto-suave">
              {resumo.cliente} · {resumo.cidade}/{resumo.uf}
            </p>
          </div>

          {podeEditar(sessao?.perfil ?? "", "obras") && (
            <Link href={`/obras/${id}/editar`} className="btn btn-secundario btn-sm">
              <Pencil className="size-3.5" />
              Editar
            </Link>
          )}
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-borda pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt className="rotulo-secao">Valor contratado</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums text-texto">
              {moeda(resumo.valorContrato)}
            </dd>
          </div>
          <div>
            <dt className="rotulo-secao">Custo realizado</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums text-texto">
              {moeda(resumo.realizado)}
              <span className="ml-1.5 text-xs font-normal text-texto-fraco">
                de {moedaCompacta(resumo.orcado)} orçados
              </span>
            </dd>
            <dd className="mt-1.5">
              <Barra valor={consumo} tom={consumo > 100 ? "perigo" : "sucesso"} />
            </dd>
          </div>
          <div>
            <dt className="rotulo-secao">Avanço físico</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums text-texto">
              {percentual(resumo.avancoFisico)}
              <span className="ml-1.5 text-xs font-normal text-texto-fraco">
                previsto {percentual(resumo.avancoPrevisto)}
              </span>
            </dd>
            <dd className="mt-1.5">
              <Barra
                valor={resumo.avancoFisico}
                tom={resumo.atrasada ? "perigo" : resumo.status === "CONCLUIDA" ? "sucesso" : "info"}
              />
            </dd>
          </div>
          <div>
            <dt className="rotulo-secao">Prazo</dt>
            <dd className="mt-1 text-sm text-texto">
              {data(resumo.dataInicio)} → {data(resumo.dataFim ?? resumo.dataPrevistaFim)}
            </dd>
            <dd className="mt-0.5 text-xs text-texto-fraco">
              {resumo.status === "CONCLUIDA"
                ? "Obra entregue"
                : resumo.diasRestantes < 0
                  ? `${numero(Math.abs(resumo.diasRestantes))} dias de atraso no contrato`
                  : `${numero(resumo.diasRestantes)} dias restantes`}
            </dd>
          </div>
          <div>
            <dt className="rotulo-secao">Faturado / recebido</dt>
            <dd className="mt-1 text-sm font-medium tabular-nums text-texto">
              {moedaCompacta(resumo.faturado)}
              <span className="ml-1.5 text-xs font-normal text-texto-fraco">
                {moedaCompacta(resumo.recebido)} liquidados
              </span>
            </dd>
            <dd className="mt-0.5 text-xs text-texto-fraco">
              Responsável técnico: {resumo.responsavel}
            </dd>
          </div>
        </dl>
      </header>

      <Abas abas={abas} />
      <div className="pt-5">{children}</div>
    </>
  );
}
