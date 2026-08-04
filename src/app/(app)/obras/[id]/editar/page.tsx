import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirSessao } from "@/lib/auth";
import { podeEditar } from "@/lib/domain";
import { atualizarObra } from "@/app/actions/obras";
import { CabecalhoPagina } from "@/components/ui";
import { FormularioObra } from "../../formulario-obra";
import { ExcluirObra } from "./excluir";

export const metadata = { title: "Editar obra" };

export default async function PaginaEditarObra({ params }: PageProps<"/obras/[id]/editar">) {
  const { id } = await params;
  const sessao = await exigirSessao();
  if (!podeEditar(sessao.perfil, "obras")) redirect(`/obras/${id}`);

  const [obra, clientes, responsaveis] = await Promise.all([
    prisma.obra.findUnique({ where: { id } }),
    prisma.cliente.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.user.findMany({
      where: { perfil: { in: ["ADMIN", "ENGENHEIRO"] }, ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  if (!obra) notFound();

  const acao = atualizarObra.bind(null, id);

  return (
    <div className="mx-auto max-w-4xl">
      <CabecalhoPagina titulo="Editar obra" descricao={`${obra.codigo} — ${obra.nome}`} />
      <FormularioObra
        acao={acao}
        valores={obra}
        clientes={clientes}
        responsaveis={responsaveis}
        rotuloBotao="Salvar alterações"
        cancelarHref={`/obras/${id}`}
      />
      {sessao.perfil === "ADMIN" && <ExcluirObra obraId={id} nome={obra.nome} />}
    </div>
  );
}
