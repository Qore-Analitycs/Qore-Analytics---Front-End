import { CardParametrosService } from "@/services/cardParametrosService";
import { toastErro } from "@/utils/toast";
import { useEffect, useState } from "react";
import type { CardParametros } from "@/@types/cardParametros";

export function useCardParametros() {
    const [dados, setDados] = useState<CardParametros>({
        porCargo: [],
        totalItens: 0
    });

    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        let ativo = true;

        async function listarTotal() {
            try {
                const resposta = await CardParametrosService.listar();
                if (ativo) {
                    setDados(resposta);
                }
            } catch {
                if (ativo) {
                    toastErro("Erro ao carregar métricas");
                }
            } finally {
                if (ativo) {
                    setCarregando(false);
                }
            }
        }

        void listarTotal();

        return () => {
            ativo = false;
        };
    }, []);

    const buscarQuantidade = (nomeCargo: string) => {
        return dados.porCargo.find(
            (cargo) => cargo.nome.toUpperCase() === nomeCargo.toUpperCase()
        )?.quantidade ?? 0;
    };

    return {
        totalMembros: dados.totalItens,
        totalAdministradores: buscarQuantidade("ADMIN"),
        totalDevs: buscarQuantidade("DEV"),
        totalQA: buscarQuantidade("QA"),
        carregando
    };
}