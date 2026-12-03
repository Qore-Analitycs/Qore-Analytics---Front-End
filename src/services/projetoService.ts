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

  const pagina = parseInteiroPositivo(filtros.pagina);
  const tamanhoPagina = parseInteiroPositivo(filtros.tamanhoPagina);

  return {
    ...(nome ? { nome } : {}),
    ...(busca ? { busca } : {}),
    ...(empresaTexto ? { empresa: empresaTexto } : {}),
    ...(empresaIdNumerico !== undefined
      ? { empresaId: empresaIdNumerico }
      : {}),
    ...(statusBool !== undefined ? { status: statusBool } : {}),
    ...(ativoBool !== undefined ? { ativo: ativoBool } : {}),
    ...(pagina !== undefined ? { pagina } : {}),
    ...(tamanhoPagina !== undefined ? { tamanhoPagina } : {}),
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

  const pagina = parseInteiroPositivo(filtros.pagina);
  if (pagina !== undefined) {
    query.pagina = pagina;
  }

  const tamanhoPagina = parseInteiroPositivo(filtros.tamanhoPagina);
  if (tamanhoPagina !== undefined) {
    query.tamanhoPagina = tamanhoPagina;
  }

  return query;
}

export interface ResultadoPaginadoProjetos {
  itens: Projeto[];
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
}

/**
 * Extrai mensagem de erro legível retornada pelos endpoints de Projeto.
 */
export function extrairMensagemErroProjeto(
  erro: unknown,
  fallback: string
): string {
  if (typeof erro === "object" && erro !== null && "response" in erro) {
    const resposta = (
      erro as {
        response?: {
          data?: { mensagem?: string; message?: string; title?: string } | string;
        };
      }
    ).response;

    const dados = resposta?.data;
    if (typeof dados === "string" && dados.trim()) {
      return dados.trim();
    }
    if (dados && typeof dados === "object") {
      if (typeof dados.mensagem === "string" && dados.mensagem.trim()) {
        return dados.mensagem.trim();
      }
      if (typeof dados.message === "string" && dados.message.trim()) {
        return dados.message.trim();
      }
      if (typeof dados.title === "string" && dados.title.trim()) {
        return dados.title.trim();
      }
    }
  }

  if (erro instanceof Error && erro.message.trim()) {
    return erro.message.trim();
  }

  return fallback;
}

export const ProjetoService = {
  async listar(filtros?: FiltrosProjeto): Promise<ResultadoPaginadoProjetos> {
    const query = montarQueryProjetos(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;

    const resposta = await api.get<Projeto[] | RespostaListaProjetos>(
      "Projeto",
      config
    );

    const paginaAtual = filtros?.pagina ?? 1;
    const tamanhoAtual = filtros?.tamanhoPagina ?? 10;

    if (Array.isArray(resposta.data)) {
      return {
        itens: resposta.data,
        pagina: paginaAtual,
        tamanhoPagina: tamanhoAtual,
        totalItens: resposta.data.length,
        totalPaginas: 1,
      };
    }

    const dados = resposta.data;
    const itens = Array.isArray(dados?.itens) ? dados.itens : [];
    const totalItens = dados?.totalItens ?? itens.length;
    const tamanhoPagina = dados?.tamanhoPagina ?? tamanhoAtual;
    const totalPaginas =
      dados?.totalPaginas ?? Math.max(1, Math.ceil(totalItens / tamanhoPagina));

    return {
      itens,
      pagina: dados?.pagina ?? paginaAtual,
      tamanhoPagina,
      totalItens,
      totalPaginas,
    };
  },

  async cadastrar(dados: CriarProjeto): Promise<Projeto> {
    const payload = {
      nome: dados.nome.trim(),
      ...(dados.empresa !== undefined ? { empresaId: dados.empresa } : {}),
    };

    const resposta = await api.post<Projeto>("Projeto", payload);

    return resposta.data;
  },

  async adicionarUsuario(
    projetoId: number,
    usuarioId: string
  ): Promise<Projeto> {
    const usuarioIdLimpo = usuarioId.trim();
    if (!Number.isInteger(projetoId) || projetoId <= 0 || !usuarioIdLimpo) {
      throw new Error("Informe um projeto e um usuário válidos.");
    }

    const resposta = await api.post<Projeto>(
      `Projeto/${projetoId}/usuarios/${encodeURIComponent(usuarioIdLimpo)}`
    );

    return resposta.data;
  },
};