/**
 * Usuário retornado dentro de cada projeto no payload de GET /api/Empresa.
 */
export interface EmpresaProjetoUsuario {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  empresaId: number;
  empresa: string;
  ativo: boolean;
}

/**
 * Projeto vinculado à empresa retornado no array `projetos` de GET /api/Empresa.
 */
export interface EmpresaProjeto {
  id: number;
  criadoEm: string;
  nome: string;
  empresaId: number;
  empresa: string;
  ativo: boolean;
  status: string;
  totalUsuarios: number;
  usuarios: EmpresaProjetoUsuario[];
}

/**
 * Entidade retornada no array de GET /api/Empresa.
 */
export interface Empresa {
  id: number;
  nome: string;
  value: string | number;
  codigo: string;
  criadoEm: string;
  totalProjetos: number;
  projetos: EmpresaProjeto[];
  status?: boolean | string;
  ativo?: boolean;
}

/**
 * Payload enviado para cadastrar uma nova empresa.
 */
export interface CriarEmpresa {
  nome: string;
}

/**
 * Valores dos filtros coletados pelo FiltroPesquisa na variante de empresas.
 */
export interface DadosFiltroEmpresas {
  buscaRapida: string;
  status: string;
}

/**
 * Query params suportados pelo endpoint GET /api/Empresa.
 */
export interface FiltrosEmpresa {
  nome?: string;
  busca?: string;
}

/**
 * Valores brutos de formulário para conversão antes da chamada à API.
 */
export interface FiltrosEmpresaFormulario {
  buscaRapida?: string;
  busca?: string;
  nome?: string;
  status?: string;
}

/**
 * Resposta alternativa caso o backend retorne a lista encapsulada em `itens`.
 */
export interface RespostaListaEmpresas {
  itens: Empresa[];
}
