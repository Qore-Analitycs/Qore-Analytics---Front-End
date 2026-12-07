import { api, obterUrlBaseApi } from "@/services/api";
import { useEffect, useState } from "react";
import type { ExecucaoDetalhe } from "@/@types/execucaoDetalhe";

const useDetalhesTeste = (id: string) => {
  const [testes, setTestes] = useState<ExecucaoDetalhe | null>(null);

  useEffect(() => {
    if (!id) return;

    let ativo = true;

    async function carregarDetalhe() {
      try {
        const response = await api.get<ExecucaoDetalhe>(
          `/Playwright/execucoes/${id}`
        );

        if (ativo) {
          setTestes(response.data);
        }
      } catch (err) {
        console.error("Erro ao listar detalhes do teste:", err);
      }
    }

    void carregarDetalhe();

    return () => {
      ativo = false;
    };
  }, [id]);

  const urlVideo = id ? `${obterUrlBaseApi()}Playwright/execucoes/${id}/video` : null;

  return { testes, setTestes, urlVideo };
};

export default useDetalhesTeste;
