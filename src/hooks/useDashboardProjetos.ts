import { useCallback, useMemo, useState } from "react";
import type { Projeto } from "@/@types/projeto";
import type { AmbienteMonitorado } from "@/components/AmbientesMonitorados/AmbientesMonitorados";
import {
  filtrarProjetosVinculadosAoUsuario,
  useProjetosVinculadosUsuario,
} from "@/hooks/useProjetosVinculadosUsuario";

export { filtrarProjetosVinculadosAoUsuario };

const formatarDetalheProjeto = (projeto: Projeto): string => {
  const urlLimpa = projeto.urlAlvo?.trim();
  if (!urlLimpa) {
    return `projeto #${projeto.id}`;
  }

  try {
    const comProtocolo = /^https?:\/\//i.test(urlLimpa)
      ? urlLimpa
      : `https://${urlLimpa}`;
    return new URL(comProtocolo).host || urlLimpa;
  } catch {
    return urlLimpa;
  }
};

/**
 * Converte um Projeto vinculado ao usuário para o formato visual do card Ambientes Monitorados.
 */
export function mapearProjetoParaAmbienteMonitorado(
  projeto: Projeto
): AmbienteMonitorado {
  const empresaTexto = projeto.empresa?.trim() || "Empresa não informada";
  const totalUsuarios =
    typeof projeto.totalUsuarios === "number"
      ? projeto.totalUsuarios
      : projeto.usuarios?.length ?? 0;
  const textoUsuarios =
    totalUsuarios === 1
      ? "1 usuário vinculado"
      : `${totalUsuarios} usuários vinculados`;

  const ativo = Boolean(projeto.ativo);
  const statusTexto = projeto.status?.trim() || (ativo ? "Ativo" : "Inativo");

  return {
    id: String(projeto.id),
    projetoId: projeto.id,
    titulo: projeto.nome?.trim() || `Projeto #${projeto.id}`,
    subtitulo: `${empresaTexto} · ${textoUsuarios}`,
    statusTexto,
    exibirPonto: ativo,
    detalheSecundario: formatarDetalheProjeto(projeto),
    variante: ativo ? "saudavel" : "operacional",
  };
}

export function useDashboardProjetos() {
  const {
    usuarioAtual,
    projetosVinculados,
    carregando,
    erro,
    recarregar,
  } = useProjetosVinculadosUsuario();

  const [projetoSelecionadoManualId, setProjetoSelecionadoManualId] = useState<
    number | null
  >(null);

  const ambientes = useMemo(
    () => projetosVinculados.map(mapearProjetoParaAmbienteMonitorado),
    [projetosVinculados]
  );

  const projetoSelecionadoId = useMemo(() => {
    if (
      projetoSelecionadoManualId !== null &&
      projetosVinculados.some(
        (projeto) => projeto.id === projetoSelecionadoManualId
      )
    ) {
      return projetoSelecionadoManualId;
    }

    const primeiroAtivo = projetosVinculados.find((projeto) => projeto.ativo);
    return primeiroAtivo?.id ?? projetosVinculados[0]?.id ?? null;
  }, [projetoSelecionadoManualId, projetosVinculados]);

  const selecionarProjeto = useCallback((projetoId: number) => {
    if (!Number.isInteger(projetoId) || projetoId <= 0) return;
    setProjetoSelecionadoManualId(projetoId);
  }, []);

  return {
    usuarioAtual,
    projetosVinculados,
    ambientes,
    projetoSelecionadoId,
    selecionarProjeto,
    carregando,
    erro,
    recarregar,
  };
}
