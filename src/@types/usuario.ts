export type Cargo = {
  id: number;
  nome: string;
};

export type ResumoPorCargo = {
  cargoId: number;
  nome: string;
  quantidade: number;
};

export type ProjetoVinculadoUsuario = {
  id: number;
  nome: string;
};

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  cargo: Cargo | null;
  projetoId?: number | null;
  projeto?: string | number | null;
  projetos?: ProjetoVinculadoUsuario[] | null;
  imagem?: string | null;
};

export type CriarUsuario = {
  nome: string;
  email: string;
  projeto?: number;
  senha: string;
  perfilId: number;
};

export type AtualizarUsuario = {
  Nome?: string;
  Email?: string;
  SenhaAtual?: string;
  NovaSenha?: string;
  ConfirmarNovaSenha?: string;
};

export type FiltrosUsuario = {
  nome?: string;
  cargo?: number;
  status?: boolean;
  empresa?: number;
  projetoId?: number;
  pagina?: number;
  tamanhoPagina?: number;
};

export interface RespostaListaUsuarios {
  porCargo?: ResumoPorCargo[];
  totalItens: number;
  itens: Usuario[];
  paginaAtual: number;
  totalPaginas: number;
}