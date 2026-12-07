import axios from "axios";
import {
  AtualizarUsuario,
  CriarUsuario,
  FiltrosUsuario,
  ProjetoVinculadoUsuario,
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

export type SessaoUsuarioBusca = {
  id?: string;
  nome?: string;
  email?: string;
};

export type VinculosUsuarioPerfil = {
  empresas: string[];
  projetos: ProjetoVinculadoUsuario[];
};

const normalizarTextoComparacao = (valor?: string | null): string =>
  typeof valor === "string" ? valor.trim().toLowerCase() : "";

/**
 * Seleciona os registros retornados por GET /api/usuarios correspondentes à sessão atual
 * priorizando comparação por id e, em fallback, por e-mail.
 */
export function filtrarRegistrosUsuarioAtual(
  itens: Usuario[],
  sessao: SessaoUsuarioBusca
): Usuario[] {
  if (!Array.isArray(itens) || itens.length === 0) {
    return [];
  }

  const idSessao = normalizarTextoComparacao(sessao.id);
  const emailSessao = normalizarTextoComparacao(sessao.email);

  if (idSessao) {
    const porId = itens.filter(
      (item) => normalizarTextoComparacao(item.id) === idSessao
    );
    if (porId.length > 0) {
      return porId;
    }
  }

  if (emailSessao) {
    return itens.filter(
      (item) => normalizarTextoComparacao(item.email) === emailSessao
    );
  }

  return [];
}

/**
 * Converte os registros do usuário em listas únicas de Empresas (`projeto`/`projetoId`)
 * e Projetos (`projetos[]`) para exibição no ModalPerfil.
 */
export function extrairVinculosUsuarioPerfil(
  registros: Usuario[]
): VinculosUsuarioPerfil {
  const empresas: string[] = [];
  const empresasVistas = new Set<string>();

  const projetos: ProjetoVinculadoUsuario[] = [];
  const projetosIdsVistos = new Set<number>();
  const projetosNomesVistos = new Set<string>();

  registros.forEach((registro) => {
    let empresaNome = "";
    if (typeof registro.projeto === "string" && registro.projeto.trim()) {
      empresaNome = registro.projeto.trim();
    } else if (
      typeof registro.projeto === "object" &&
      registro.projeto !== null &&
      "nome" in registro.projeto
    ) {
      const nomeObj = String(
        (registro.projeto as { nome?: unknown }).nome ?? ""
      ).trim();
      if (nomeObj) {
        empresaNome = nomeObj;
      }
    } else if (
      typeof registro.projeto === "number" &&
      Number.isInteger(registro.projeto) &&
      registro.projeto > 0
    ) {
      empresaNome = `#${registro.projeto}`;
    } else if (
      typeof registro.projetoId === "number" &&
      Number.isInteger(registro.projetoId) &&
      registro.projetoId > 0
    ) {
      empresaNome = `#${registro.projetoId}`;
    }

    if (empresaNome) {
      const chaveEmpresa = empresaNome.toLowerCase();
      if (!empresasVistas.has(chaveEmpresa)) {
        empresasVistas.add(chaveEmpresa);
        empresas.push(empresaNome);
      }
    }

    if (Array.isArray(registro.projetos)) {
      registro.projetos.forEach((proj) => {
        if (!proj || typeof proj !== "object") return;
        const idNum =
          typeof proj.id === "number" ? proj.id : Number(proj.id ?? 0);
        const idValido =
          Number.isInteger(idNum) && idNum > 0 ? idNum : 0;
        const nomeLimpo =
          typeof proj.nome === "string" ? proj.nome.trim() : "";

        if (!nomeLimpo && idValido === 0) return;

        const nomeExibicao = nomeLimpo || `Projeto #${idValido}`;
        const chaveNome = nomeExibicao.toLowerCase();

        if (idValido > 0 && projetosIdsVistos.has(idValido)) {
          return;
        }
        if (idValido === 0 && projetosNomesVistos.has(chaveNome)) {
          return;
        }

        if (idValido > 0) {
          projetosIdsVistos.add(idValido);
        }
        projetosNomesVistos.add(chaveNome);
        projetos.push({
          id: idValido,
          nome: nomeExibicao,
        });
      });
    }
  });

  return { empresas, projetos };
}

export function extrairMensagemErroUsuario(
  error: unknown,
  fallback = "Não foi possível processar os dados do usuário."
): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as
      | {
          mensagem?: string;
          message?: string;
          title?: string;
          errors?: Record<string, string[]>;
        }
      | string
      | undefined;

    if (typeof data === "string" && data.trim()) {
      return data.trim();
    }

    if (data && typeof data === "object") {
      if (typeof data.mensagem === "string" && data.mensagem.trim()) {
        return data.mensagem.trim();
      }
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message.trim();
      }
      if (data.errors) {
        const primeiraMensagem = Object.values(data.errors)
          .flat()
          .find((item) => typeof item === "string" && item.trim().length > 0);
        if (primeiraMensagem) return primeiraMensagem.trim();
      }
      if (typeof data.title === "string" && data.title.trim()) {
        return data.title.trim();
      }
    }

    if (status === 401) {
      return "Sua sessão expirou ou não está autenticada. Faça login novamente.";
    }
    if (status === 403) {
      return "Você não possui permissão para realizar esta operação.";
    }
    if (status === 404) {
      return "Usuário não encontrado.";
    }
    if (status && status >= 500) {
      return "Erro interno no servidor ao processar dados do usuário.";
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

const TAMANHO_BUSCA_USUARIOS = 100;

async function buscarCorrespondenciasPaginadas(
  sessao: SessaoUsuarioBusca,
  nomeFiltro?: string
): Promise<Usuario[]> {
  const primeiraPagina = await UsuarioService.listar({
    ...(nomeFiltro ? { nome: nomeFiltro } : {}),
    pagina: 1,
    tamanhoPagina: TAMANHO_BUSCA_USUARIOS,
  });

  const encontrados = filtrarRegistrosUsuarioAtual(
    primeiraPagina.itens,
    sessao
  );
  if (primeiraPagina.totalPaginas <= 1) {
    return encontrados;
  }

  const paginasRestantes = await Promise.all(
    Array.from({ length: primeiraPagina.totalPaginas - 1 }, (_, idx) =>
      UsuarioService.listar({
        ...(nomeFiltro ? { nome: nomeFiltro } : {}),
        pagina: idx + 2,
        tamanhoPagina: TAMANHO_BUSCA_USUARIOS,
      })
    )
  );

  const acumulados = [...encontrados];
  paginasRestantes.forEach((pagina) => {
    acumulados.push(...filtrarRegistrosUsuarioAtual(pagina.itens, sessao));
  });

  return acumulados;
}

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

  async obterRegistrosUsuarioAtual(
    sessao: SessaoUsuarioBusca
  ): Promise<Usuario[]> {
    const nomeLimpo = sessao.nome?.trim() || undefined;

    if (nomeLimpo) {
      const porNome = await buscarCorrespondenciasPaginadas(sessao, nomeLimpo);
      if (porNome.length > 0) {
        return porNome;
      }
    }

    return await buscarCorrespondenciasPaginadas(sessao);
  },

  async buscarPorId(id: string): Promise<Usuario> {
    const idLimpo = id.trim();
    if (!idLimpo) {
      throw new Error("ID do usuário não informado.");
    }

    const resposta = await api.get<Usuario>(
      `usuarios/${encodeURIComponent(idLimpo)}`
    );

    return resposta.data;
  },

  async desativar(id: string): Promise<void> {
    const idLimpo = id.trim();
    if (!idLimpo) {
      throw new Error("ID do usuário não informado.");
    }

    await api.patch(`usuarios/desativar/${encodeURIComponent(idLimpo)}`);
  },

  async ativar(id: string): Promise<void> {
    const idLimpo = id.trim();
    if (!idLimpo) {
      throw new Error("ID do usuário não informado.");
    }

    await api.patch(`usuarios/ativar/${encodeURIComponent(idLimpo)}`);
  },
};