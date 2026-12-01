export type Cargo = {
  id: number;
  nome: string;
};

export type ProjetoUsuario = {
  id: number;
  nome: string;
};

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  cargo: Cargo | null;
  projeto?: ProjetoUsuario | number | string | null;
  projetoId?: number | null;
  projetoNome?: string | null;
  imagem: string;
};

/**
 * Filtros aceitos pelo endpoint GET /api/usuarios.
 */
export type FiltrosUsuario = {
  nome?: string;
  cargo?: number;
  status?: boolean;
  projeto?: number;
  projetoId?: number;
};

/**
 * Estrutura alternativa de resposta retornada por GET /api/usuarios.
 */
export type RespostaListaUsuarios = {
  itens: Usuario[];
};

export type CriarUsuario = {
  nome: string;
  email: string;
  projeto?: number;
  projetoId?: number;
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
