import {
  AtualizarUsuario,
  CriarUsuario,
  FiltrosUsuario,
  ResumoPorCargo,
  Usuario,
} from "@/@types/usuario";
import { UsuarioService } from "@/services/usuarioService";
import { toastErro, toastSucesso } from "@/utils/toast";
import { useCallback, useEffect, useState } from "react";

type UseUsuarioOptions = {
  buscarPerfilLogado?: boolean;
  tamanhoPagina?: number;
};

export function useUsuario({
  buscarPerfilLogado = false,
  tamanhoPagina = 10,
}: UseUsuarioOptions = {}) {
  const [u, setU] = useState<Usuario[]>([]);
  const [me, setMe] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState<boolean>(false);

  const [filtrosAtivos, setFiltrosAtivos] = useState<FiltrosUsuario>({});
  const [pagina, setPagina] = useState<number>(1);
  const [totalPaginas, setTotalPaginas] = useState<number>(1);
  const [totalItens, setTotalItens] = useState<number>(0);
  const [porCargo, setPorCargo] = useState<ResumoPorCargo[]>([]);

  const listarU = useCallback(
    async (
      filtros: FiltrosUsuario = filtrosAtivos,
      paginaAlvo: number = pagina
    ) => {
      setCarregando(true);
      try {
        const resposta = await UsuarioService.listar({
          ...filtros,
          pagina: paginaAlvo,
          tamanhoPagina,
        });

        setU(resposta.itens);
        setPagina(resposta.paginaAtual || paginaAlvo);
        setTotalPaginas(resposta.totalPaginas || 1);
        setTotalItens(resposta.totalItens || 0);
        setPorCargo(resposta.porCargo ?? []);
      } catch (error) {
        console.error("Erro ao listar usuários:", error);
        toastErro("Erro ao listar usuários");
      } finally {
        setCarregando(false);
      }
    },
    [filtrosAtivos, pagina, tamanhoPagina]
  );

  const buscarUsuarios = useCallback(
    async (novosFiltros: FiltrosUsuario) => {
      setFiltrosAtivos(novosFiltros);
      setPagina(1);
      await listarU(novosFiltros, 1);
    },
    [listarU]
  );

  const mudarPagina = useCallback(
    async (novaPagina: number) => {
      if (novaPagina < 1 || novaPagina > totalPaginas) return;
      setPagina(novaPagina);
      await listarU(filtrosAtivos, novaPagina);
    },
    [filtrosAtivos, listarU, totalPaginas]
  );

  async function getMe() {
    try {
      const dados = await UsuarioService.getMe();
      setMe(dados);
    } catch (error) {
      console.error(error);
      toastErro("Erro ao buscar usuário logado");
    }
  }

  async function cadastrarU(dados: CriarUsuario) {
    try {
      const novoU = await UsuarioService.cadastrar(dados);
      toastSucesso("Usuário cadastrado com sucesso");
      return novoU;
    } catch (error) {
      toastErro("Erro ao cadastrar usuário");
      return;
    }
  }

  async function atualizarU(id: string, dados: AtualizarUsuario) {
    try {
      await UsuarioService.atualizar(id, dados);
      await listarU(filtrosAtivos, pagina);
      toastSucesso("Perfil atualizado com sucesso!");
      return true;
    } catch (error: any) {
      console.error("Erro ao atualizar:", error.response?.data || error);
      const mensagemApi =
        typeof error.response?.data === "string"
          ? error.response.data
          : error.response?.data?.message ||
            error.response?.data?.title ||
            "Erro ao atualizar perfil";

      toastErro(mensagemApi);
      return false;
    }
  }

  useEffect(() => {
    if (buscarPerfilLogado) {
      getMe();
    }
  }, [buscarPerfilLogado]);

  useEffect(() => {
    void listarU({}, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    u,
    carregando,
    filtrosAtivos,
    pagina,
    totalPaginas,
    totalItens,
    porCargo,
    buscarUsuarios,
    listarU,
    mudarPagina,
    cadastrarU,
    atualizarU,
    me,
    getMe,
  };
}