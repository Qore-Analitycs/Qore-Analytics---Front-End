import type { FiltrosHistorico, HistoricoExecucao } from "@/@types/historico";
import type { OpcaoSelect } from "@/components/select/select";
import { HistoricoService } from "@/services/historicoService";
import { toastErro } from "@/utils/toast";
import { useCallback, useEffect, useRef, useState } from "react";

export type UseHistoricoOptions = {
  carregarAutomaticamente?: boolean;
};

const mesclarOpcoes = (
  anteriores: OpcaoSelect[],
  novas: OpcaoSelect[]
): OpcaoSelect[] => {
  if (novas.length === 0) return anteriores;

  const mapa = new Map<string, string>();
  anteriores.forEach((op) => mapa.set(op.valor, op.texto));

  let houveAlteracao = false;
  novas.forEach((op) => {
    if (!mapa.has(op.valor) || mapa.get(op.valor) !== op.texto) {
      mapa.set(op.valor, op.texto);
      houveAlteracao = true;
    }
  });

  if (!houveAlteracao) return anteriores;

  return Array.from(mapa.entries())
    .map(([valor, texto]) => ({ valor, texto }))
    .sort((a, b) => a.texto.localeCompare(b.texto, "pt-BR"));
};

const extrairOpcoesDeHistorico = (dados: HistoricoExecucao[]) => {
  const projetos: OpcaoSelect[] = [];
  const responsaveis: OpcaoSelect[] = [];

  dados.forEach((item) => {
    if (
      typeof item.projetoId === "number" &&
      Number.isInteger(item.projetoId) &&
      item.projetoId > 0
    ) {
      projetos.push({
        valor: String(item.projetoId),
        texto: item.projetoNome?.trim() || `Projeto #${item.projetoId}`,
      });
    }

    const usuarioId = item.executadoPorId?.trim();
    const usuarioNome = item.executadoPorNome?.trim();
    if (usuarioId && usuarioNome) {
      responsaveis.push({
        valor: usuarioId,
        texto: usuarioNome,
      });
    }
  });

  return { projetos, responsaveis };
};

export function useHistorico(opcoes?: UseHistoricoOptions) {
  const carregarAutomaticamente = opcoes?.carregarAutomaticamente ?? true;

  const [historico, setHistorico] = useState<HistoricoExecucao[]>([]);
  const [projetosDisponiveis, setProjetosDisponiveis] = useState<OpcaoSelect[]>(
    []
  );
  const [responsaveisDisponiveis, setResponsaveisDisponiveis] = useState<
    OpcaoSelect[]
  >([]);
  const [carregando, setCarregando] = useState<boolean>(
    carregarAutomaticamente
  );
  const [erro, setErro] = useState<string | null>(null);
  const [filtrosAtivos, setFiltrosAtivos] = useState<FiltrosHistorico>({});
  const requestIdRef = useRef(0);

  const atualizarCatalogos = useCallback((dados: HistoricoExecucao[]) => {
    const { projetos, responsaveis } = extrairOpcoesDeHistorico(dados);
    setProjetosDisponiveis((ant) => mesclarOpcoes(ant, projetos));
    setResponsaveisDisponiveis((ant) => mesclarOpcoes(ant, responsaveis));
  }, []);

  const listarHistorico = useCallback(
    async (filtros?: FiltrosHistorico) => {
      const reqId = ++requestIdRef.current;

      setCarregando(true);
      setErro(null);

      try {
        const dados = await HistoricoService.listar(filtros);

        if (reqId !== requestIdRef.current) return [];

        setHistorico(dados);
        atualizarCatalogos(dados);
        return dados;
      } catch (error) {
        if (reqId !== requestIdRef.current) return [];
        console.error("Erro ao listar histórico de testes:", error);
        setErro("Erro ao carregar o histórico de testes.");
        toastErro("Erro ao carregar histórico de testes");
        return [];
      } finally {
        if (reqId === requestIdRef.current) {
          setCarregando(false);
        }
      }
    },
    [atualizarCatalogos]
  );

  const buscarHistorico = useCallback(
    async (novosFiltros: FiltrosHistorico) => {
      setFiltrosAtivos(novosFiltros);
      return await listarHistorico(novosFiltros);
    },
    [listarHistorico]
  );

  useEffect(() => {
    if (!carregarAutomaticamente) return;

    let ativo = true;

    async function carregarInicial() {
      const reqId = ++requestIdRef.current;

      try {
        const dados = await HistoricoService.listar();
        if (ativo && reqId === requestIdRef.current) {
          setHistorico(dados);
          setErro(null);
          atualizarCatalogos(dados);
        }
      } catch (error) {
        if (ativo && reqId === requestIdRef.current) {
          console.error("Erro ao listar histórico de testes:", error);
          setErro("Erro ao carregar o histórico de testes.");
          toastErro("Erro ao carregar histórico de testes");
        }
      } finally {
        if (ativo && reqId === requestIdRef.current) {
          setCarregando(false);
        }
      }
    }

    void carregarInicial();

    return () => {
      ativo = false;
    };
  }, [carregarAutomaticamente, atualizarCatalogos]);

  return {
    historico,
    projetosDisponiveis,
    responsaveisDisponiveis,
    carregando,
    erro,
    filtrosAtivos,
    listarHistorico,
    buscarHistorico,
  };
}
