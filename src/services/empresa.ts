import type {
  CriarEmpresa,
  Empresa,
  FiltrosEmpresa,
  FiltrosEmpresaFormulario,
  RespostaListaEmpresas,
} from "@/@types/empresa";
import { api } from "./api";

const limparTextoParametro = (valor?: string): string | undefined => {
  if (typeof valor !== "string") return undefined;
  const limpo = valor.trim();
  return limpo.length > 0 ? limpo : undefined;
};

const normalizarTexto = (valor?: string): string =>
  (valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/**
 * Converte os valores coletados pelo FiltroPesquisa (variante de empresas)
 * para os query params aceitos por GET /api/Empresa (`nome` e `busca`),
 * omitindo valores vazios ou compostos apenas por espaços.
 */
export function converterFiltrosEmpresaParaApi(
  filtros: FiltrosEmpresaFormulario
): FiltrosEmpresa {
  const nome = limparTextoParametro(filtros.nome);
  const busca =
    limparTextoParametro(filtros.buscaRapida) ??
    limparTextoParametro(filtros.busca);

  return {
    ...(nome ? { nome } : {}),
    ...(busca ? { busca } : {}),
  };
}

/**
 * Monta apenas os query params válidos (`nome` e `busca`) para GET /api/Empresa,
 * omitindo parâmetros vazios, com apenas espaços ou `undefined`.
 */
export function montarQueryEmpresas(
  filtros?: FiltrosEmpresa
): Record<string, string> {
  if (!filtros) return {};

  const query: Record<string, string> = {};

  const nome = limparTextoParametro(filtros.nome);
  if (nome) {
    query.nome = nome;
  }

  const busca = limparTextoParametro(filtros.busca);
  if (busca) {
    query.busca = busca;
  }

  return query;
}

/**
 * Resolve se uma empresa está ativa com base nos campos disponíveis no payload.
 */
export function empresaEstaAtiva(empresa: Empresa): boolean {
  if (typeof empresa.status === "boolean") {
    return empresa.status;
  }

  if (typeof empresa.status === "string" && empresa.status.trim()) {
    const statusNorm = normalizarTexto(empresa.status);
    if (["ativo", "ativa", "true", "1", "sim"].includes(statusNorm)) {
      return true;
    }
    if (["inativo", "inativa", "false", "0", "nao"].includes(statusNorm)) {
      return false;
    }
  }

  if (typeof empresa.ativo === "boolean") {
    return empresa.ativo;
  }

  if (Array.isArray(empresa.projetos) && empresa.projetos.length > 0) {
    return empresa.projetos.some(
      (projeto) =>
        projeto.ativo || normalizarTexto(projeto.status) === "ativo"
    );
  }

  return true;
}

/**
 * Aplica filtro local de status sobre o array retornado por GET /api/Empresa
 * quando o endpoint não aceita `status` como query param.
 */
export function filtrarEmpresasPorStatus(
  empresas: Empresa[],
  status?: string
): Empresa[] {
  const statusNorm = normalizarTexto(status);

  if (
    !statusNorm ||
    statusNorm === "todos" ||
    statusNorm === "todos os status"
  ) {
    return empresas;
  }

  if (statusNorm === "ativo" || statusNorm === "true") {
    return empresas.filter((empresa) => empresaEstaAtiva(empresa));
  }

  if (statusNorm === "inativo" || statusNorm === "false") {
    return empresas.filter((empresa) => !empresaEstaAtiva(empresa));
  }

  return empresas;
}

export const EmpresaService = {
  async listar(filtros?: FiltrosEmpresa): Promise<Empresa[]> {
    const query = montarQueryEmpresas(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;

    const resposta = await api.get<Empresa[] | RespostaListaEmpresas>(
      "Empresa",
      config
    );

    if (Array.isArray(resposta.data)) {
      return resposta.data;
    }

    return Array.isArray(resposta.data?.itens) ? resposta.data.itens : [];
  },

  async cadastrar(dados: CriarEmpresa): Promise<Empresa> {
    const payload = {
      nome: dados.nome.trim(),
    };

    const resposta = await api.post<Empresa>("Empresa", payload);

    return resposta.data;
  },
};
