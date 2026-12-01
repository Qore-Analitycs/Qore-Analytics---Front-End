import type {
  CriarProjeto,
  FiltrosProjeto,
  FiltrosProjetoFormulario,
  Projeto,
  RespostaListaProjetos,
} from "@/@types/projeto";
import { api } from "./api";

const VALORES_IGNORADOS_FILTRO = new Set([
  "",
  "todos",
  "todas",
  "todos os status",
  "nenhum",
  "nenhuma",
  "nenhuma selecionada",
]);

const limparTextoParametro = (valor?: string): string | undefined => {
  if (typeof valor !== "string") return undefined;
  const limpo = valor.trim();
  if (!limpo || VALORES_IGNORADOS_FILTRO.has(limpo.toLowerCase())) {
    return undefined;
  }
  return limpo;
};

const parseInteiroPositivo = (
  valor?: number | string
): number | undefined => {
  if (typeof valor === "number") {
    return Number.isInteger(valor) && valor > 0 ? valor : undefined;
  }

  if (typeof valor !== "string") return undefined;

  const limpo = valor.trim();
  if (!limpo || VALORES_IGNORADOS_FILTRO.has(limpo.toLowerCase())) {
    return undefined;
  }

  const numero = Number(limpo);
  return Number.isInteger(numero) && numero > 0 ? numero : undefined;
};

const parseBooleano = (valor?: boolean | string): boolean | undefined => {
  if (typeof valor === "boolean") return valor;
  if (typeof valor !== "string") return undefined;

  const normalizado = valor.trim().toLowerCase();
  if (!normalizado || VALORES_IGNORADOS_FILTRO.has(normalizado)) {
    return undefined;
  }

  if (normalizado === "ativo" || normalizado === "true") return true;
  if (normalizado === "inativo" || normalizado === "false") return false;

  return undefined;
};

/**
 * Converte os valores coletados pelo FiltroPesquisa (variante de projetos)
 * para os query params aceitos por GET /api/Projeto, omitindo opções padrão
 * ou valores vazios/inválidos.
 */
export function converterFiltrosProjetoParaApi(
  filtros: FiltrosProjetoFormulario
): FiltrosProjeto {
  const nome = limparTextoParametro(filtros.nome);
  const busca =
    limparTextoParametro(filtros.buscaRapida) ??
    limparTextoParametro(filtros.busca);

  const empresaIdNumerico =
    parseInteiroPositivo(filtros.empresaId) ??
    parseInteiroPositivo(filtros.empresa);

  const empresaTexto =
    empresaIdNumerico === undefined
      ? limparTextoParametro(filtros.empresa)
      : undefined;

  const statusBool = parseBooleano(filtros.status);
  const ativoBool = parseBooleano(filtros.ativo) ?? statusBool;

  return {
    ...(nome ? { nome } : {}),
    ...(busca ? { busca } : {}),
    ...(empresaTexto ? { empresa: empresaTexto } : {}),
    ...(empresaIdNumerico !== undefined
      ? { empresaId: empresaIdNumerico }
      : {}),
    ...(statusBool !== undefined ? { status: statusBool } : {}),
    ...(ativoBool !== undefined ? { ativo: ativoBool } : {}),
  };
}

/**
 * Monta apenas os query params válidos para GET /api/Projeto,
 * omitindo chaves com valor undefined, vazio ou inválido.
 */
export function montarQueryProjetos(
  filtros?: FiltrosProjeto
): Record<string, string | number | boolean> {
  if (!filtros) return {};

  const query: Record<string, string | number | boolean> = {};

  const nome = limparTextoParametro(filtros.nome);
  if (nome) {
    query.nome = nome;
  }

  const busca = limparTextoParametro(filtros.busca);
  if (busca) {
    query.busca = busca;
  }

  const empresa = limparTextoParametro(filtros.empresa);
  if (empresa) {
    query.empresa = empresa;
  }

  const empresaId = parseInteiroPositivo(filtros.empresaId);
  if (empresaId !== undefined) {
    query.empresaId = empresaId;
  }

  const status = parseBooleano(filtros.status);
  if (status !== undefined) {
    query.status = status;
  }

  const ativo = parseBooleano(filtros.ativo);
  if (ativo !== undefined) {
    query.ativo = ativo;
  }

  return query;
}

export const ProjetoService = {
  async listar(filtros?: FiltrosProjeto): Promise<Projeto[]> {
    const query = montarQueryProjetos(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;

    const resposta = await api.get<Projeto[] | RespostaListaProjetos>(
      "Projeto",
      config
    );

    if (Array.isArray(resposta.data)) {
      return resposta.data;
    }

    return Array.isArray(resposta.data?.itens) ? resposta.data.itens : [];
  },

  async cadastrar(dados: CriarProjeto): Promise<Projeto> {
    const payload = {
      nome: dados.nome.trim(),
      ...(dados.empresa !== undefined ? { empresaId: dados.empresa } : {}),
    };

    const resposta = await api.post<Projeto>("Projeto", payload);

    return resposta.data;
  },
};
