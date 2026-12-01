import {api, apiLocal} from "@/services/api";
import {useEffect, useState} from "react";
import {Execucao} from "@/@types/execucao";
import {ExecucaoDetalhe} from "@/@types/execucaoDetalhe";

const useHistorico = (id:string) => {
    const [testes, setTestes] = useState<ExecucaoDetalhe | null >(null);
    const [urlVideo, setUrlVideo] = useState<string | null>(null);

    async function listarTeste(id: string) {
        try {
            const response = await api.get(`/Playwright/execucoes/${id}`);

            setTestes(response.data);

            console.log(response.data);
        } catch (err) {
            console.error("Erro ao listar histórico:", err);
        }
    }

    async function exibirVideo(id: string) {
        try {
            setUrlVideo(`${apiLocal}Playwright/execucoes/${id}/video`);
        } catch (err) {
            console.error("Erro ao listar histórico:", err);
        }
    }

    useEffect(() => {
        listarTeste(id);
        exibirVideo(id);
    }, [id]);

    return {testes, setTestes, urlVideo};
};

export default useHistorico;
