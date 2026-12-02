import type { OpcaoSelect } from "@/components/select/select";

export type Projeto = IProjeto;

/**
 * Usuário vinculado a um projeto retornado no array `usuarios` de GET /api/Projeto.
 */
export interface UsuarioProjeto {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  empresaId: number;
  empresa: string;
  ativo: boolean;
}

/**
 * Alias mantido para compatibilidade com consumidores existentes de @/@types/projeto.
 */
export type Usuario = UsuarioProjeto;

/**
 * Entidade retornada no array de GET /api/Projeto.
 */
export interface IProjeto {
  id: number;
  criadoEm: string;
  nome: string;
  empresaId: number;
  empresa: string;
  ativo: boolean;
  status: string;
  totalUsuarios: number;
  usuarios: UsuarioProjeto[];
  urlAlvo?: string | null;
}

/**
 * Payload enviado para cadastrar um novo projeto.
 */
export interface CriarProjeto {
  nome: string;
  empresa?: number;
}

/**
 * Opção de empresa aceita nos seletores de filtro de projetos.
 */
export type OpcaoEmpresaProjeto = string | OpcaoSelect;

/**
 * Valores dos filtros coletados pelo FiltroPesquisa na variante de projetos.
 */
export interface DadosFiltroProjetos {
  buscaRapida: string;
  empresa: string;
  status: string;
}

/**
 * Query params opcionais suportados pelo endpoint GET /api/Projeto.
 */
export interface FiltrosProjeto {
  nome?: string;
  busca?: string;
  empresa?: string;
  empresaId?: number;
  status?: boolean;
  ativo?: boolean;
  pagina?: number;
  tamanhoPagina?: number;
}

/**
 * Valores brutos de formulário para conversão antes da chamada a GET /api/Projeto.
 */
export interface FiltrosProjetoFormulario {
  buscaRapida?: string;
  busca?: string;
  nome?: string;
  empresa?: string;
  empresaId?: number | string;
  status?: string | boolean;
  ativo?: string | boolean;
  pagina?: number | string;
  tamanhoPagina?: number | string;
}

/**
 * Resposta alternativa caso o backend retorne a lista encapsulada em `itens`.
 */
export interface RespostaListaProjetos {
  itens: Projeto[];
  pagina?: number;
  tamanhoPagina?: number;
  totalItens?: number;
  totalPaginas?: number;
}