import { useEffect, useState } from "react";
import secureLocalStorage from "react-secure-storage";
import { UsuarioService } from "@/services/usuarioService";

interface PerfilCargoObjeto {
  nome?: string;
}

interface RespostaPerfilMe {
  cargo?: string | PerfilCargoObjeto | null;
  Cargo?: string | PerfilCargoObjeto | null;
}

const extrairCargoNormalizado = (
  dados: RespostaPerfilMe | null | undefined
): string => {
  if (!dados) return "";
  const cargoBruto = dados.cargo ?? dados.Cargo;
  if (!cargoBruto) return "";

  if (typeof cargoBruto === "object" && "nome" in cargoBruto) {
    return String(cargoBruto.nome ?? "")
      .trim()
      .toUpperCase();
  }

  return String(cargoBruto).trim().toUpperCase();
};

export function cargoEhAdmin(
  dados: RespostaPerfilMe | null | undefined
): boolean {
  const cargo = extrairCargoNormalizado(dados);
  return cargo === "ADMIN" || cargo === "ADMINISTRADOR";
}

export interface UsePermissaoAdminResult {
  ehAdmin: boolean;
  carregandoPermissao: boolean;
}

/**
 * Verifica com o back-end se o usuário autenticado possui perfil ADMIN.
 */
export function usePermissaoAdmin(): UsePermissaoAdminResult {
  const [ehAdmin, setEhAdmin] = useState(false);
  const [carregandoPermissao, setCarregandoPermissao] = useState(true);

  useEffect(() => {
    let ativo = true;

    const verificarPermissao = async () => {
      const token = secureLocalStorage.getItem("Token");
      if (!token) {
        if (ativo) {
          setEhAdmin(false);
          setCarregandoPermissao(false);
        }
        return;
      }

      try {
        const dados = (await UsuarioService.getMe()) as RespostaPerfilMe;
        if (ativo) {
          setEhAdmin(cargoEhAdmin(dados));
        }
      } catch {
        if (ativo) {
          setEhAdmin(false);
        }
      } finally {
        if (ativo) {
          setCarregandoPermissao(false);
        }
      }
    };

    void verificarPermissao();

    return () => {
      ativo = false;
    };
  }, []);

  return { ehAdmin, carregandoPermissao };
}
