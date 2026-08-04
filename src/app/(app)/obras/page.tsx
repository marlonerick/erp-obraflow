import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { listarResumoObras } from "@/lib/queries";
import { podeEditar, STATUS_OBRA } from "@/lib/domain";
import { sessaoAtual } from "@/lib/auth";
import { data, moeda, moedaCompacta, numero, percentual } from "@/lib/format";
import { BadgeDominio, BarraComRotulo, CabecalhoPagina, Cartao, Vazio } from "@/components/ui";
import { BarraFiltros, CampoBusca, LimparFiltros, SeletorFiltro } from "@/components/filtros";

export const metadata = { title: "Obras" };

export default async function PaginaObras({ searchParams }: PageProps<"/obras">) {
  const { q = "", status = "", cliente = "" } = (await searchParams) as Record<string, string>;

  const [todas, clientes, sessao] = await Promise.all([
    listarResumoObras(),
    prisma.cliente.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    sessaoAtual(),
  ]);

  const termo = q.trim().toLowerCase();
  const obras = todas.filter((o) => {
    if (status && o.status !== status) return false;
    if (cliente && o.cliente !== cliente) return false;
    if (!termo) return true;
    return [o.nome, o.codigo, o.cliente, o.cidade, o.responsavel]
      .join(" ")
      .toLowerCase()
      .includes(termo);
  });

  const totalCarteira = obras.reduce((s, o) => s + o.valorContrato, 0);
  const totalRealizado = obras.reduce((s, o) => s + o.realizado, 0);
  const podeCriar = podeEditar(sessao?.perfil ?? "", "obras");

  return (
    <>
      <CabecalhoPagina
        titulo="Obras"
        descricao={`${numero(obras.length)} de ${numero(todas.length)} obras · ${moedaCompacta(totalCarteira)} em contratos · ${moedaCompacta(totalRealizado)} de custo realizado`}
        acoes={
          podeCriar && (
            <Link href="/obras/nova" className="btn btn-primario">
              <Plus className="size-4" />
              Nova obra
            </Link>
          )
        }
      />

      <BarraFiltros>
        <CampoBusca placeholder="Buscar por nome, código, cliente ou cidade" />
        <SeletorFiltro parametro="status" rotulo="Status" opcoes={STATUS_OBRA.itens} />
        <SeletorFiltro
          parametro="cliente"
          rotulo="Cliente"
          opcoes={clientes.map((c) => ({ valor: c.nome, label: c.nome }))}
        />
        <LimparFiltros parametros={["q", "status", "cliente"]} />
      </BarraFiltros>

      <Cartao semPadding>
        {obras.length === 0 ? (
          <Vazio titulo="Nenhuma obra encontrada">
            Ajuste os filtros ou cadastre uma nova obra.
          </Vazio>
        ) : (
          <div className="rolagem-x">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Obra</th>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th>Avanço físico</th>
                  <th className="num">Contrato</th>
                  <th className="num">Realizado</th>
                  <th className="num">Consumo</th>
                  <th className="num">Término</th>
                </tr>
              </thead>
              <tbody>
                {obras.map((o) => {
                  const consumo = o.orcado > 0 ? (o.realizado / o.orcado) * 100 : 0;
                  return (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/obras/${o.id}`} className="block max-w-[20rem]">
                          <span className="block truncate text-sm font-medium text-texto hover:text-acento">
                            {o.nome}
                          </span>
                          <span className="block text-xs text-texto-fraco">
                            {o.codigo} · {o.cidade}/{o.uf} · resp. {o.responsavel}
                          </span>
                        </Link>
                      </td>
                      <td className="max-w-[14rem] truncate text-sm text-texto-suave">{o.cliente}</td>
                      <td>
                        <BadgeDominio catalogo={STATUS_OBRA} valor={o.status} />
                      </td>
                      <td>
                        <BarraComRotulo
                          valor={o.avancoFisico}
                          tom={o.atrasada ? "perigo" : o.status === "CONCLUIDA" ? "sucesso" : "info"}
                        />
                        <span className="mt-1 block text-[0.7rem] text-texto-fraco">
                          previsto {percentual(o.avancoPrevisto, 0)}
                          {o.atrasada && (
                            <span style={{ color: "var(--perigo)" }}>
                              {" "}
                              · {percentual(o.desvioFisico, 0)}
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="num">{moeda(o.valorContrato)}</td>
                      <td className="num">{moeda(o.realizado)}</td>
                      <td
                        className="num"
                        style={{ color: consumo > 100 ? "var(--perigo)" : undefined }}
                      >
                        {o.orcado > 0 ? percentual(consumo) : "—"}
                      </td>
                      <td className="num text-xs text-texto-suave">
                        {data(o.dataFim ?? o.dataPrevistaFim)}
                        {o.status !== "CONCLUIDA" && o.diasRestantes < 0 && (
                          <span className="block" style={{ color: "var(--perigo)" }}>
                            {Math.abs(o.diasRestantes)} dias vencido
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Cartao>
    </>
  );
}
