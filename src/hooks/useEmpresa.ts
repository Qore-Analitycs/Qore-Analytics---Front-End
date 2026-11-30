import { useCallback, useEffect, useState } from "react";
import { CriarEmpresa, Empresa } from "@/@types/empresa";
import { EmpresaService } from "@/services/empresa";
import { toastErro, toastInfo } from "@/utils/toast";

export function useEmpresa() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);

  const listarEmpresas = useCallback(async () => {
    setCarregando(true);
    try {
      const dados = await EmpresaService.listar();
      setEmpresas(dados);
    } catch (error) {
      toastInfo("Erro ao listar empresas");
    } finally {
      setCarregando(false);
    }
  }, []);

  async function cadastrarEmpresa(dados: CriarEmpresa) {
    try {
      const novaEmpresa = await EmpresaService.cadastrar(dados);

      setEmpresas((antigos) => [novaEmpresa, ...antigos]);

      return novaEmpresa;
    } catch (error) {
      toastErro("Erro ao cadastrar empresa");
      return;
    }
  }

  useEffect(() => {
    listarEmpresas();
  }, [listarEmpresas]);

  return {
    empresas,
    carregando,
    cadastrarEmpresa,
  };
}