import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirSessao } from "@/lib/auth";
import { podeEditar } from "@/lib/domain";
import { criarObra } from "@/app/actions/obras";
import { CabecalhoPagina } from "@/components/ui";
import { FormularioObra } from "../formulario-obra";

export const metadata = { title: "Nova obra" };

export default async function PaginaNovaObra() {
  const sessao = await exigirSessao();
  if (!podeEditar(sessao.perfil, "obras")) redirect("/obras");

  const [clientes, responsaveis] = await Promise.all([
    prisma.cliente.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.user.findMany({
      where: { perfil: { in: ["ADMIN", "ENGENHEIRO"] }, ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  const anoAtual = new Date().getFullYear();
  const ultima = await prisma.obra.findFirst({
    where: { codigo: { startsWith: `OB-${anoAtual}-` } },
    orderBy: { codigo: "desc" },
    select: { codigo: true },
  });
  const proximo = String(Number(ultima?.codigo.split("-")[2] ?? 0) + 1).padStart(3, "0");

  return (
    <div className="mx-auto max-w-4xl">
      <CabecalhoPagina
        titulo="Nova obra"
        descricao="Cadastre o contrato. O cronograma, o orçamento e o centro de custo são montados em seguida."
      />
      <FormularioObra
        acao={criarObra}
        clientes={clientes}
        responsaveis={responsaveis}
        rotuloBotao="Cadastrar obra"
        cancelarHref="/obras"
        valores={{
          codigo: `OB-${anoAtual}-${proximo}`,
          nome: "",
          descricao: "",
          clienteId: "",
          responsavelId: "",
          endereco: "",
          cidade: "",
          uf: "SP",
          cep: "",
          status: "PLANEJAMENTO",
          dataInicio: "",
          dataPrevistaFim: "",
          dataFim: null,
          valorContrato: 0,
          areaConstruida: 0,
        }}
      />
    </div>
  );
}
