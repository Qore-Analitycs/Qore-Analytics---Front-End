import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import type { UsuarioSessaoMe } from "@/@types/dashboard";
import type { Projeto } from "@/@types/projeto";
import {
  extrairMensagemErroProjeto,
  ProjetoService,
} from "@/services/projetoService";
import { UsuarioService } from "@/services/usuarioService";
import { cargoEhAdmin } from "@/services/permissoes";

const TAMANHO_PAGINA_PROJETOS = 100;

const normalizarTexto = (valor?: string | null): string =>
  typeof valor === "string" ? valor.trim().toLowerCase() : "";

const parseIdNumericoPositivo = (valor: unknown): number | null => {
  if (typeof valor === "number") {
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }
  if (typeof valor === "string" && valor.trim()) {
    const numero = Number(valor.trim());
    return Number.isInteger(numero) && numero > 0 ? numero : null;
  }
  return null;
};

const extrairIdsProjetosUsuario = (usuario: UsuarioSessaoMe): Set<number> => {
  const ids = new Set<number>();

  const idDireto = parseIdNumericoPositivo(
    usuario.projetoId ?? usuario.ProjetoId
  );
  if (idDireto !== null) {
    ids.add(idDireto);
  }

  const listaIds = usuario.projetosIds ?? usuario.ProjetosIds ?? [];
  if (Array.isArray(listaIds)) {
    listaIds.forEach((item) => {
      const id = parseIdNumericoPositivo(item);
      if (id !== null) ids.add(id);
    });
  }

  const listaProjetos = usuario.projetos ?? usuario.Projetos ?? [];
  if (Array.isArray(listaProjetos)) {
    listaProjetos.forEach((item) => {
      if (typeof item === "number") {
        const id = parseIdNumericoPositivo(item);
        if (id !== null) ids.add(id);
        return;
      }

      if (item && typeof item === "object") {
        const id = parseIdNumericoPositivo(
          item.projetoId ?? item.ProjetoId ?? item.id ?? item.Id
        );
        if (id !== null) ids.add(id);
      }
    });
  }

  return ids;
};

/**
 * Filtra os projetos retornados pela API mantendo apenas aqueles
 * em que o usuário autenticado está explicitamente vinculado
 * (ou todos os projetos quando o usuário possui perfil ADMIN).
 */
export function filtrarProjetosVinculadosAoUsuario(
  projetos: Projeto[],
  usuario: UsuarioSessaoMe | null | undefined
): Projeto[] {
  if (!usuario || !Array.isArray(projetos) || projetos.length === 0) {
    return [];
  }

  if (cargoEhAdmin(usuario)) {
    return projetos;
  }

  const usuarioId = normalizarTexto(
    usuario.id ?? usuario.Id ?? usuario.usuarioId ?? usuario.UsuarioId
  );
  const usuarioEmail = normalizarTexto(usuario.email ?? usuario.Email);
  const idsProjetosDiretos = extrairIdsProjetosUsuario(usuario);

  if (!usuarioId && !usuarioEmail && idsProjetosDiretos.size === 0) {
    return [];
  }

  return projetos.filter((projeto) => {
    if (idsProjetosDiretos.has(projeto.id)) {
      return true;
    }

    if (!Array.isArray(projeto.usuarios) || projeto.usuarios.length === 0) {
      return false;
    }

    return projeto.usuarios.some((membro) => {
      const membroRecord = membro as unknown as Record<string, unknown>;
      const membroId = normalizarTexto(
        (membro.id ?? membroRecord.Id ?? membroRecord.usuarioId) as
          | string
          | undefined
      );
      if (usuarioId && membroId && membroId === usuarioId) {
        return true;
      }

      const membroEmail = normalizarTexto(
        (membro.email ?? membroRecord.Email) as string | undefined
      );
      return Boolean(
        usuarioEmail && membroEmail && membroEmail === usuarioEmail
      );
    });
  });
}

async function listarTodosProjetosPaginados(): Promise<Projeto[]> {
  const primeiraPagina = await ProjetoService.listar({
    pagina: 1,
    tamanhoPagina: TAMANHO_PAGINA_PROJETOS,
  });

  const mapa = new Map<number, Projeto>();
  primeiraPagina.itens.forEach((projeto) => {
    mapa.set(projeto.id, projeto);
  });

  if (primeiraPagina.totalPaginas > 1) {
    const tamanho = primeiraPagina.tamanhoPagina || TAMANHO_PAGINA_PROJETOS;
    const paginasRestantes = await Promise.all(
      Array.from(
        { length: primeiraPagina.totalPaginas - 1 },
        (_, indice) =>
          ProjetoService.listar({
            pagina: indice + 2,
            tamanhoPagina: tamanho,
          })
      )
    );

    paginasRestantes.forEach((pagina) => {
      pagina.itens.forEach((projeto) => {
        mapa.set(projeto.id, projeto);
      });
    });
  }

  return Array.from(mapa.values());
}

export async function buscarProjetosVinculadosAoUsuarioAtual() {
  const [me, todosProjetos] = await Promise.all([
    UsuarioService.getMe() as Promise<UsuarioSessaoMe>,
    listarTodosProjetosPaginados(),
  ]);

  const vinculados = filtrarProjetosVinculadosAoUsuario(todosProjetos, me);

  return {
    me: me ?? null,
    vinculados,
  };
}

const extrairMensagemErroVinculo = (error: unknown): string => {
  const fallback =
    "Não foi possível carregar os projetos vinculados ao seu usuário.";
  const mensagemExtraida = extrairMensagemErroProjeto(error, "");

  if (mensagemExtraida && !axios.isAxiosError(error)) {
    return mensagemExtraida;
  }

  if (axios.isAxiosError(error)) {
    if (mensagemExtraida && !/^Request failed with status/i.test(mensagemExtraida)) {
      return mensagemExtraida;
    }
    const status = error.response?.status;
    if (status === 401) {
      return "Sua sessão expirou ou não está autenticada. Faça login novamente.";
    }
    if (status === 403) {
      return "Você não possui permissão para visualizar estes projetos.";
    }
    if (status && status >= 500) {
      return "Erro interno no servidor ao carregar os projetos vinculados.";
    }
  }

  return mensagemExtraida || fallback;
};

/**
 * Carrega a sessão atual (`Autenticacao/me`) e retorna apenas os projetos
 * vinculados ao usuário autenticado, tratando loading, lista vazia e erro.
 */
export function useProjetosVinculadosUsuario() {
  const [usuarioAtual, setUsuarioAtual] = useState<UsuarioSessaoMe | null>(
    null
  );
  const [projetosVinculados, setProjetosVinculados] = useState<Projeto[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const montadoRef = useRef(true);

  const aplicarResultadoSucesso = useCallback(
    ({
      me,
      vinculados,
    }: Awaited<ReturnType<typeof buscarProjetosVinculadosAoUsuarioAtual>>) => {
      setUsuarioAtual(me);
      setProjetosVinculados(vinculados);
      setErro(null);
    },
    []
  );

  const aplicarResultadoErro = useCallback((error: unknown) => {
    console.error("Erro ao carregar projetos vinculados ao usuário:", error);
    setProjetosVinculados([]);
    setErro(extrairMensagemErroVinculo(error));
  }, []);

  const recarregar = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setCarregando(true);
    setErro(null);

    try {
      const resultado = await buscarProjetosVinculadosAoUsuarioAtual();
      if (!montadoRef.current || reqId !== requestIdRef.current) return;
      aplicarResultadoSucesso(resultado);
    } catch (error) {
      if (!montadoRef.current || reqId !== requestIdRef.current) return;
      aplicarResultadoErro(error);
    } finally {
      if (montadoRef.current && reqId === requestIdRef.current) {
        setCarregando(false);
      }
    }
  }, [aplicarResultadoErro, aplicarResultadoSucesso]);

  useEffect(() => {
    montadoRef.current = true;
    const reqId = ++requestIdRef.current;

    async function carregarInicial() {
      try {
        const resultado = await buscarProjetosVinculadosAoUsuarioAtual();
        if (!montadoRef.current || reqId !== requestIdRef.current) return;
        aplicarResultadoSucesso(resultado);
      } catch (error) {
        if (!montadoRef.current || reqId !== requestIdRef.current) return;
        aplicarResultadoErro(error);
      } finally {
        if (montadoRef.current && reqId === requestIdRef.current) {
          setCarregando(false);
        }
      }
    }

    void carregarInicial();

    return () => {
      montadoRef.current = false;
    };
  }, [aplicarResultadoErro, aplicarResultadoSucesso]);

  return {
    usuarioAtual,
    projetosVinculados,
    ehAdmin: cargoEhAdmin(usuarioAtual),
    carregando,
    erro,
    recarregar,
  };
}

