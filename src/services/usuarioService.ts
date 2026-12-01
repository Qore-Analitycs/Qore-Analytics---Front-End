import {
  AtualizarUsuario,
  CriarUsuario,
  FiltrosUsuario,
  RespostaListaUsuarios,
  Usuario,
} from "@/@types/usuario";
import { api } from "@/services/api";
import { toastErro } from "@/utils/toast";

export type FiltrosUsuarioFormulario = {
  busca?: string;
  cargo?: string;
  status?: string;
  projeto?: string;
  projetoId?: string | number;
};

const VALORES_IGNORADOS_FILTRO = new Set([
  "",
  "todos",
  "todos os cargos",
  "todos os projetos",
  "todos os status",
  "nenhum",
  "nenhum selecionado",
  "nenhuma",
  "nenhuma selecionada",
]);

const parseInteiroPositivo = (valor?: string | number): number | undefined => {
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

const parseStatusBooleano = (valor?: string | boolean): boolean | undefined => {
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
 * Converte os valores em string coletados pelo FiltroPesquisa para os tipos
 * esperados por GET /api/usuarios, omitindo opções padrão ou vazias.
 */
export function converterFiltrosUsuarioParaApi(
  filtros: FiltrosUsuarioFormulario
): FiltrosUsuario {
  const nomeLimpo = filtros.busca?.trim();
  const cargoId = parseInteiroPositivo(filtros.cargo);
  const statusBool = parseStatusBooleano(filtros.status);
  const projetoId =
    parseInteiroPositivo(filtros.projetoId) ??
    parseInteiroPositivo(filtros.projeto);

  return {
    ...(nomeLimpo ? { nome: nomeLimpo } : {}),
    ...(cargoId !== undefined ? { cargo: cargoId } : {}),
    ...(statusBool !== undefined ? { status: statusBool } : {}),
    ...(projetoId !== undefined
      ? { projeto: projetoId, projetoId }
      : {}),
  };
}

/**
 * Monta apenas os query params válidos de filtro para GET /api/usuarios,
 * omitindo chaves com valor undefined ou inválido.
 */
const montarQueryUsuarios = (
  filtros?: FiltrosUsuario
): Record<string, string | number | boolean> => {
  if (!filtros) return {};

  const query: Record<string, string | number | boolean> = {};

  const nomeLimpo = filtros.nome?.trim();
  if (nomeLimpo) {
    query.nome = nomeLimpo;
  }

  const cargoId = parseInteiroPositivo(filtros.cargo);
  if (cargoId !== undefined) {
    query.cargo = cargoId;
  }

  if (typeof filtros.status === "boolean") {
    query.status = filtros.status;
  }

  const projetoId = parseInteiroPositivo(filtros.projetoId);
  if (projetoId !== undefined) {
    query.projetoId = projetoId;
  }

  const projeto = parseInteiroPositivo(filtros.projeto);
  if (projeto !== undefined) {
    query.projeto = projeto;
  }

  return query;
};

export const UsuarioService = {
  async listar(filtros?: FiltrosUsuario): Promise<Usuario[]> {
    const query = montarQueryUsuarios(filtros);
    const config =
      Object.keys(query).length > 0 ? { params: query } : undefined;
    const resposta = await api.get<RespostaListaUsuarios | Usuario[]>(
      "usuarios",
      config
    );

    if (Array.isArray(resposta.data)) {
      return resposta.data;
    }

    return Array.isArray(resposta.data?.itens) ? resposta.data.itens : [];
  },

  async cadastrar(dados: CriarUsuario): Promise<Usuario> {
    const projetoId = dados.projetoId ?? dados.projeto;
    const payload = {
      nome: dados.nome,
      email: dados.email,
      senha: dados.senha,
      perfilId: dados.perfilId,
      ...(projetoId !== undefined ? { projetoId } : {}),
    };

    const resposta = await api.post<Usuario>("usuarios", payload);

    return resposta.data;
  },

  async atualizar(id: string, dados: AtualizarUsuario) {
    if (!id) {
      toastErro("Erro ao buscar id de usuario");
      throw new Error("ID do usuário não informado.");
    }

    const formData = new FormData();

    if (dados.Nome) formData.append("Nome", dados.Nome);
    if (dados.Email) formData.append("Email", dados.Email);
    if (dados.SenhaAtual) formData.append("SenhaAtual", dados.SenhaAtual);
    if (dados.NovaSenha) formData.append("NovaSenha", dados.NovaSenha);
    if (dados.ConfirmarNovaSenha) {
      formData.append("ConfirmarNovaSenha", dados.ConfirmarNovaSenha);
    }

    await api.patch(`usuarios/alterar/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  async getMe() {
    const resposta = await api.get("Autenticacao/me");

    return resposta.data;
  },
};
