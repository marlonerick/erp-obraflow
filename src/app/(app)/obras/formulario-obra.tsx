"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { Route } from "next";
import Link from "next/link";
import { AlertCircle, Save } from "lucide-react";
import { STATUS_OBRA } from "@/lib/domain";
import { paraInputDate } from "@/lib/format";
import type { EstadoForm } from "@/app/actions/obras";

export type ValoresObra = {
  id?: string;
  codigo: string;
  nome: string;
  descricao: string | null;
  clienteId: string;
  responsavelId: string;
  endereco: string;
  cidade: string;
  uf: string;
  cep: string | null;
  status: string;
  dataInicio: Date | string;
  dataPrevistaFim: Date | string;
  dataFim: Date | string | null;
  valorContrato: number;
  areaConstruida: number;
};

type Opcao = { id: string; nome: string };

function Botao({ rotulo }: { rotulo: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primario" disabled={pending}>
      <Save className="size-4" />
      {pending ? "Salvando..." : rotulo}
    </button>
  );
}

export function FormularioObra({
  acao,
  valores,
  clientes,
  responsaveis,
  rotuloBotao,
  cancelarHref,
}: {
  acao: (estado: EstadoForm, dados: FormData) => Promise<EstadoForm>;
  valores?: ValoresObra;
  clientes: Opcao[];
  responsaveis: Opcao[];
  rotuloBotao: string;
  cancelarHref: Route;
}) {
  const [estado, submeter] = useActionState<EstadoForm, FormData>(acao, {});
  const v = (campo: keyof ValoresObra, padrao = "") =>
    estado.campos?.[campo] ?? (valores ? String(valores[campo] ?? "") : padrao);

  return (
    <form action={submeter} className="space-y-6">
      {estado.erro && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm"
          style={{ color: "var(--perigo)", background: "var(--perigo-fundo)" }}
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {estado.erro}
        </p>
      )}

      <fieldset className="cartao p-5">
        <legend className="rotulo-secao px-1">Identificação</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label htmlFor="codigo" className="rotulo">
              Código da obra
            </label>
            <input
              id="codigo"
              name="codigo"
              required
              defaultValue={v("codigo")}
              placeholder="OB-2026-010"
              className="campo font-mono uppercase"
            />
            <p className="ajuda">Identificador usado como centro de custo.</p>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="nome" className="rotulo">
              Nome da obra
            </label>
            <input
              id="nome"
              name="nome"
              required
              defaultValue={v("nome")}
              placeholder="Residencial Jardim das Acácias — Torre 1"
              className="campo"
            />
          </div>

          <div className="sm:col-span-6">
            <label htmlFor="descricao" className="rotulo">
              Descrição
            </label>
            <textarea
              id="descricao"
              name="descricao"
              rows={2}
              defaultValue={v("descricao")}
              placeholder="Escopo resumido do contrato."
              className="campo resize-y"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="clienteId" className="rotulo">
              Cliente
            </label>
            <select id="clienteId" name="clienteId" required defaultValue={v("clienteId")} className="campo">
              <option value="">Selecione...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="responsavelId" className="rotulo">
              Responsável técnico
            </label>
            <select
              id="responsavelId"
              name="responsavelId"
              required
              defaultValue={v("responsavelId")}
              className="campo"
            >
              <option value="">Selecione...</option>
              {responsaveis.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="cartao p-5">
        <legend className="rotulo-secao px-1">Localização</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-4">
            <label htmlFor="endereco" className="rotulo">
              Endereço
            </label>
            <input id="endereco" name="endereco" required defaultValue={v("endereco")} className="campo" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cep" className="rotulo">
              CEP
            </label>
            <input id="cep" name="cep" defaultValue={v("cep")} placeholder="13000-000" className="campo" />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="cidade" className="rotulo">
              Cidade
            </label>
            <input id="cidade" name="cidade" required defaultValue={v("cidade")} className="campo" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="uf" className="rotulo">
              UF
            </label>
            <input
              id="uf"
              name="uf"
              required
              maxLength={2}
              defaultValue={v("uf")}
              placeholder="SP"
              className="campo uppercase"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="cartao p-5">
        <legend className="rotulo-secao px-1">Contrato e prazos</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label htmlFor="status" className="rotulo">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={v("status", "PLANEJAMENTO")}
              className="campo"
            >
              {STATUS_OBRA.itens.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="valorContrato" className="rotulo">
              Valor contratado (R$)
            </label>
            <input
              id="valorContrato"
              name="valorContrato"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={v("valorContrato")}
              className="campo tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="areaConstruida" className="rotulo">
              Área construída (m²)
            </label>
            <input
              id="areaConstruida"
              name="areaConstruida"
              type="number"
              step="0.01"
              min="0"
              defaultValue={v("areaConstruida", "0")}
              className="campo tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dataInicio" className="rotulo">
              Início
            </label>
            <input
              id="dataInicio"
              name="dataInicio"
              type="date"
              required
              defaultValue={
                estado.campos?.dataInicio ?? (valores ? paraInputDate(valores.dataInicio) : "")
              }
              className="campo"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dataPrevistaFim" className="rotulo">
              Término previsto
            </label>
            <input
              id="dataPrevistaFim"
              name="dataPrevistaFim"
              type="date"
              required
              defaultValue={
                estado.campos?.dataPrevistaFim ??
                (valores ? paraInputDate(valores.dataPrevistaFim) : "")
              }
              className="campo"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dataFim" className="rotulo">
              Término real
            </label>
            <input
              id="dataFim"
              name="dataFim"
              type="date"
              defaultValue={estado.campos?.dataFim ?? (valores ? paraInputDate(valores.dataFim) : "")}
              className="campo"
            />
            <p className="ajuda">Preencher apenas na entrega.</p>
          </div>
        </div>
      </fieldset>

      <div className="flex items-center justify-end gap-2">
        <Link href={cancelarHref} className="btn btn-secundario">
          Cancelar
        </Link>
        <Botao rotulo={rotuloBotao} />
      </div>
    </form>
  );
}
