"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirPermissao } from "@/lib/auth";
import { STATUS_OBRA } from "@/lib/domain";

export type EstadoForm = { erro?: string; campos?: Record<string, string> };

const esquema = z
  .object({
    codigo: z
      .string()
      .trim()
      .min(3, "Informe o código da obra.")
      .regex(/^[A-Za-z0-9-]+$/, "Use apenas letras, números e hífen."),
    nome: z.string().trim().min(4, "Informe o nome da obra."),
    descricao: z.string().trim().optional(),
    clienteId: z.string().min(1, "Selecione o cliente."),
    responsavelId: z.string().min(1, "Selecione o responsável técnico."),
    endereco: z.string().trim().min(4, "Informe o endereço."),
    cidade: z.string().trim().min(2, "Informe a cidade."),
    uf: z.string().trim().length(2, "UF deve ter 2 letras."),
    cep: z.string().trim().optional(),
    status: z.enum(STATUS_OBRA.valores as [string, ...string[]]),
    dataInicio: z.string().min(1, "Informe a data de início."),
    dataPrevistaFim: z.string().min(1, "Informe a data prevista de término."),
    dataFim: z.string().optional(),
    valorContrato: z.coerce.number().positive("O valor do contrato deve ser maior que zero."),
    areaConstruida: z.coerce.number().min(0, "Área inválida."),
  })
  .refine((d) => new Date(d.dataPrevistaFim) > new Date(d.dataInicio), {
    message: "O término previsto precisa ser posterior ao início.",
    path: ["dataPrevistaFim"],
  });

function ler(dados: FormData) {
  return Object.fromEntries(
    [
      "codigo", "nome", "descricao", "clienteId", "responsavelId", "endereco", "cidade",
      "uf", "cep", "status", "dataInicio", "dataPrevistaFim", "dataFim", "valorContrato",
      "areaConstruida",
    ].map((c) => [c, String(dados.get(c) ?? "")]),
  );
}

function paraRegistro(d: z.infer<typeof esquema>) {
  return {
    codigo: d.codigo.toUpperCase(),
    nome: d.nome,
    descricao: d.descricao || null,
    clienteId: d.clienteId,
    responsavelId: d.responsavelId,
    endereco: d.endereco,
    cidade: d.cidade,
    uf: d.uf.toUpperCase(),
    cep: d.cep || null,
    status: d.status,
    dataInicio: new Date(d.dataInicio),
    dataPrevistaFim: new Date(d.dataPrevistaFim),
    dataFim: d.dataFim ? new Date(d.dataFim) : null,
    valorContrato: d.valorContrato,
    areaConstruida: d.areaConstruida,
  };
}

export async function criarObra(_estado: EstadoForm, dados: FormData): Promise<EstadoForm> {
  await exigirPermissao("obras");
  const campos = ler(dados);
  const parsed = esquema.safeParse(campos);
  if (!parsed.success) {
    return { erro: parsed.error.issues[0]?.message ?? "Dados inválidos.", campos };
  }

  let id: string;
  try {
    const obra = await prisma.obra.create({ data: paraRegistro(parsed.data) });
    id = obra.id;
  } catch {
    return { erro: `Já existe uma obra com o código ${parsed.data.codigo.toUpperCase()}.`, campos };
  }

  revalidatePath("/obras");
  revalidatePath("/");
  redirect(`/obras/${id}`);
}

export async function atualizarObra(
  obraId: string,
  _estado: EstadoForm,
  dados: FormData,
): Promise<EstadoForm> {
  await exigirPermissao("obras");
  const campos = ler(dados);
  const parsed = esquema.safeParse(campos);
  if (!parsed.success) {
    return { erro: parsed.error.issues[0]?.message ?? "Dados inválidos.", campos };
  }

  try {
    await prisma.obra.update({ where: { id: obraId }, data: paraRegistro(parsed.data) });
  } catch {
    return { erro: "Não foi possível salvar. Verifique se o código já está em uso.", campos };
  }

  revalidatePath("/obras");
  revalidatePath(`/obras/${obraId}`);
  revalidatePath("/");
  redirect(`/obras/${obraId}`);
}

export async function excluirObra(obraId: string) {
  await exigirPermissao("obras");
  await prisma.obra.delete({ where: { id: obraId } });
  revalidatePath("/obras");
  revalidatePath("/");
  redirect("/obras");
}

/** Atualiza o percentual concluído de uma etapa do cronograma. */
export async function atualizarProgressoEtapa(etapaId: string, percentual: number) {
  await exigirPermissao("cronograma");
  const valor = Math.max(0, Math.min(100, percentual));
  const etapa = await prisma.etapa.update({
    where: { id: etapaId },
    data: { percentualConcluido: valor },
    select: { obraId: true, parentId: true },
  });

  // o pai passa a refletir a média ponderada das filhas
  if (etapa.parentId) {
    const filhas = await prisma.etapa.findMany({
      where: { parentId: etapa.parentId },
      select: { pesoFinanceiro: true, percentualConcluido: true },
    });
    const peso = filhas.reduce((s, f) => s + f.pesoFinanceiro, 0) || 1;
    const media = filhas.reduce((s, f) => s + f.pesoFinanceiro * f.percentualConcluido, 0) / peso;
    await prisma.etapa.update({
      where: { id: etapa.parentId },
      data: { percentualConcluido: Math.round(media * 100) / 100 },
    });
  }

  revalidatePath(`/obras/${etapa.obraId}/cronograma`);
  revalidatePath(`/obras/${etapa.obraId}`);
  revalidatePath("/");
}
