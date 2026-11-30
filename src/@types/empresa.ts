export interface Empresa {
    id: number;
    nome: string;
    totalProjetos: number;
    status: boolean;
}

export interface CriarEmpresa {
    nome: string;
}