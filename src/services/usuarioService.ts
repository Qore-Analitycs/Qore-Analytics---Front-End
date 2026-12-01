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
  empresa?: string; // <-- Adicionado aqui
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

export function converterFiltrosUsuarioParaApi(
  filtros: FiltrosUsuarioFormulario
): FiltrosUsuario {
  const nomeLimpo = filtros.busca?.trim();
  const cargoId =
    filtros.cargo && filtros.cargo !== "todos"
      ? parseInteiroPositivo(filtros.cargo)
      : undefined;
  const statusBool = parseStatusBooleano(filtros.status);
  const empresaId =
    filtros.empresa && filtros.empresa !== "nenhuma"
      ? parseInteiroPositivo(filtros.empresa)
      : undefined;
  const projetoId = parseInteiroPositivo(filtros.projetoId ?? filtros.projeto);

  return {
    ...(nomeLimpo ? { nome: nomeLimpo } : {}),
    ...(cargoId !== undefined ? { cargo: cargoId } : {}),
    ...(statusBool !== undefined ? { status: statusBool } : {}),
    ...(empresaId !== undefined ? { empresa: empresaId } : {}),
    ...(projetoId !== undefined ? { projetoId } : {}),
  };
}

const montarQueryUsuarios = (
  filtros?: FiltrosUsuario
): Record<string, string | number | boolean> => {
  const query: Record<string, string | number | boolean> = {
    pagina: filtros?.pagina && filtros.pagina > 0 ? filtros.pagina : 1,
    tamanhoPagina:
      filtros?.tamanhoPagina && filtros.tamanhoPagina > 0
        ? filtros.tamanhoPagina
        : 10,
  };

  if (!filtros) return query;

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

  const empresaId = parseInteiroPositivo(filtros.empresa);
  if (empresaId !== undefined) {
    query.empresa = empresaId;
  }

  const projetoId = parseInteiroPositivo(filtros.projetoId);
  if (projetoId !== undefined) {
    query.projetoId = projetoId;
  }

  return query;
};

export const UsuarioService = {
  async listar(filtros?: FiltrosUsuario): Promise<RespostaListaUsuarios> {
    const query = montarQueryUsuarios(filtros);
    const paginaAtual = Number(query.pagina) || 1;
    const tamanhoPagina = Number(query.tamanhoPagina) || 10;

    const resposta = await api.get<RespostaListaUsuarios | Usuario[]>(
      "usuarios",
      { params: query }
    );

    if (Array.isArray(resposta.data)) {
      return {
        porCargo: [],
        itens: resposta.data,
        totalItens: resposta.data.length,
        paginaAtual,
        totalPaginas: Math.max(
          1,
          Math.ceil(resposta.data.length / tamanhoPagina)
        ),
      };
    }

    const itens = Array.isArray(resposta.data?.itens)
      ? resposta.data.itens
      : [];
    const totalItens =
      typeof resposta.data?.totalItens === "number"
        ? resposta.data.totalItens
        : itens.length;

    return {
      porCargo: Array.isArray(resposta.data?.porCargo)
        ? resposta.data.porCargo
        : [],
      itens,
      totalItens,
      paginaAtual,
      totalPaginas: Math.max(1, Math.ceil(totalItens / tamanhoPagina)),
    };
  },

  async cadastrar(dados: CriarUsuario): Promise<Usuario> {
    const payload = {
      nome: dados.nome,
      email: dados.email,
      senha: dados.senha,
      perfilId: dados.perfilId,
      projetoId: dados.projeto,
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