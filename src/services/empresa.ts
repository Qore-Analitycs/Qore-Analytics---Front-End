import { CriarEmpresa, Empresa } from "@/@types/empresa";
import { api } from "./api";

export const EmpresaService = {
    async listar(): Promise<Empresa[]> {
        const resposta = await api.get<Empresa[]>("Empresa");

        return resposta.data;
    },

      async cadastrar(dados: CriarEmpresa): Promise<Empresa> {
        const payload = {
            nome: dados.nome
        }

        const resposta = await api.post<Empresa>("Empresa", payload);

        return resposta.data
    }
}