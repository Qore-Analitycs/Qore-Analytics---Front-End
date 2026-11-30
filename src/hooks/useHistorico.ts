
import { api } from "@/services/api";
import { useEffect, useState } from "react";
import { Execucao } from "@/@types/execucao";

const useHistorico = () => {
    const [testes, setTestes] = useState<Execucao>([]);

    async function listarTestes() {
        try {
            const response = await api.get<Execucao>("/Playwright/historico");

            setTestes(response.data);
        } catch (err) {
            console.error("Erro ao listar histórico:", err);
        }
    }

    useEffect(() => {
        listarTestes();
    }, []);

    return { testes, setTestes };
};

export default useHistorico;
