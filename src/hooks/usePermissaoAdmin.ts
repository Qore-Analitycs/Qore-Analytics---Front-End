import { useSessaoUsuario } from "@/contexts/SessaoContext";
import { cargoEhAdmin } from "@/services/permissoes";

export { cargoEhAdmin };

export interface UsePermissaoAdminResult {
  ehAdmin: boolean;
  carregandoPermissao: boolean;
}

/**
 * Verifica com a sessão autenticada centralizada se o usuário possui perfil ADMIN.
 */
export function usePermissaoAdmin(): UsePermissaoAdminResult {
  const { autenticado, perfil, carregando } = useSessaoUsuario();

  return {
    ehAdmin: autenticado && perfil === "ADMIN",
    carregandoPermissao: carregando,
  };
}
