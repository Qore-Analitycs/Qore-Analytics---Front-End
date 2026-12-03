export type PerfilUsuario = "ADMIN" | "QA" | "DEV";

export type ItemMenuId =
  | "painel"
  | "criacaoDeTeste"
  | "historico"
  | "usuarioPermissoes"
  | "projetos"
  | "empresas";

export interface ItemMenuNavegacao {
  id: ItemMenuId;
  label: string;
  href: string;
  icone: string;
}

export const ITENS_NAVEGACAO_SIDEBAR: readonly ItemMenuNavegacao[] = [
  {
    id: "painel",
    label: "Painel",
    href: "/dashboard",
    icone: "fa-solid fa-chart-line",
  },
  {
    id: "criacaoDeTeste",
    label: "Criação de Teste",
    href: "/criacaoDeTeste",
    icone: "fa-solid fa-clipboard",
  },
  {
    id: "historico",
    label: "Histórico",
    href: "/historico",
    icone: "fa-solid fa-list",
  },
  {
    id: "usuarioPermissoes",
    label: "Usuário / Permissões",
    href: "/usuarioPermissoes",
    icone: "fa-solid fa-users",
  },
  {
    id: "projetos",
    label: "Projetos",
    href: "/projetos",
    icone: "fa-solid fa-diagram-project",
  },
  {
    id: "empresas",
    label: "Empresas",
    href: "/empresas",
    icone: "fa-solid fa-building",
  },
];

interface RegraPermissaoPerfil {
  acessoIrrestrito: boolean;
  itensMenu: readonly ItemMenuId[];
  rotasPermitidas: readonly string[];
  podeCriarExecucao: boolean;
}

const PERMISSOES_POR_PERFIL: Record<PerfilUsuario, RegraPermissaoPerfil> = {
  ADMIN: {
    acessoIrrestrito: true,
    itensMenu: ITENS_NAVEGACAO_SIDEBAR.map((item) => item.id),
    rotasPermitidas: [],
    podeCriarExecucao: true,
  },
  QA: {
    acessoIrrestrito: false,
    itensMenu: ["painel", "criacaoDeTeste", "historico"],
    rotasPermitidas: [
      "/dashboard",
      "/criacaoDeTeste",
      "/historico",
      "/DetalhesTeste",
    ],
    podeCriarExecucao: true,
  },
  DEV: {
    acessoIrrestrito: false,
    itensMenu: ["painel", "historico"],
    rotasPermitidas: ["/dashboard", "/historico", "/DetalhesTeste"],
    podeCriarExecucao: false,
  },
};

const ROTAS_PUBLICAS = new Set(["/", "/login", "/_error", "/404", "/500"]);

const ALIASES_CARGO: Record<string, PerfilUsuario> = {
  ADMIN: "ADMIN",
  ADMINISTRADOR: "ADMIN",
  ADMINISTRATOR: "ADMIN",
  "3": "ADMIN",
  QA: "QA",
  "ANALISTA DE QUALIDADE": "QA",
  "ANALISTA QA": "QA",
  ANALISTA_QA: "QA",
  "QUALITY ASSURANCE": "QA",
  "2": "QA",
  DEV: "DEV",
  DESENVOLVEDOR: "DEV",
  DEVELOPER: "DEV",
  "1": "DEV",
};

const CLAIM_ROLE_DOTNET =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

export const EVENTO_SESSAO_ATUALIZADA = "qore:sessao-atualizada";

export function notificarMudancaSessao(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENTO_SESSAO_ATUALIZADA));
  }
}

export function normalizarTextoCargo(cargoBruto: unknown): string {
  if (cargoBruto === null || cargoBruto === undefined) return "";

  if (typeof cargoBruto === "object") {
    const registro = cargoBruto as Record<string, unknown>;
    const valorInterno =
      registro.nome ?? registro.Nome ?? registro.name ?? registro.Name;
    if (valorInterno === undefined || valorInterno === null) return "";
    return String(valorInterno).trim();
  }

  return String(cargoBruto).trim();
}

export function normalizarCargo(cargoBruto: unknown): PerfilUsuario | null {
  const texto = normalizarTextoCargo(cargoBruto).toUpperCase();
  if (!texto) return null;
  return ALIASES_CARGO[texto] ?? null;
}

export function extrairCargoDeUsuario(dados: unknown): PerfilUsuario | null {
  if (!dados || typeof dados !== "object") {
    return normalizarCargo(dados);
  }

  const registro = dados as Record<string, unknown>;
  const candidatos = [
    registro.cargo,
    registro.Cargo,
    registro.perfil,
    registro.Perfil,
    registro.role,
    registro.Role,
  ];

  for (const candidato of candidatos) {
    const perfil = normalizarCargo(candidato);
    if (perfil) return perfil;
  }

  return null;
}

export function cargoEhAdmin(dados: unknown): boolean {
  return extrairCargoDeUsuario(dados) === "ADMIN";
}

function decodificarPayloadJwt(
  token: string | null | undefined
): Record<string, unknown> | null {
  if (!token || typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length < 2) return null;

  try {
    const base64Url = partes[1];
    const base64 = base64Url
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(base64Url.length / 4) * 4, "=");

    if (typeof window === "undefined" || typeof window.atob !== "function") {
      return null;
    }

    const json = window.atob(base64);
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function tokenJwtExpirado(token: string | null | undefined): boolean {
  const payload = decodificarPayloadJwt(token);
  if (!payload) return true;
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now();
}

export function extrairCargoDeTokenJwt(
  token: string | null | undefined
): PerfilUsuario | null {
  const payload = decodificarPayloadJwt(token);
  if (!payload) return null;

  const candidatos = [
    payload[CLAIM_ROLE_DOTNET],
    payload.role,
    payload.roles,
    payload.cargo,
    payload.perfil,
  ];

  for (const candidato of candidatos) {
    if (Array.isArray(candidato)) {
      for (const item of candidato) {
        const perfil = normalizarCargo(item);
        if (perfil) return perfil;
      }
      continue;
    }

    const perfil = normalizarCargo(candidato);
    if (perfil) return perfil;
  }

  return null;
}

function normalizarPathname(pathname: string): string {
  const semQuery = pathname.split("?")[0]?.split("#")[0] ?? "/";
  const limpo = semQuery.trim();
  if (!limpo || limpo === "/") return "/";
  return limpo.replace(/\/+$/, "").toLowerCase();
}

export function rotaEhPublica(pathname: string): boolean {
  return ROTAS_PUBLICAS.has(normalizarPathname(pathname));
}

function rotaCorrespondeAoPrefixo(
  pathnameNormalizado: string,
  prefixo: string
): boolean {
  const prefixoNormalizado = normalizarPathname(prefixo);
  return (
    pathnameNormalizado === prefixoNormalizado ||
    pathnameNormalizado.startsWith(`${prefixoNormalizado}/`)
  );
}

export function usuarioPodeAcessarRota(
  perfil: PerfilUsuario | null,
  pathname: string
): boolean {
  if (rotaEhPublica(pathname)) {
    return true;
  }

  if (!perfil) {
    return false;
  }

  const regra = PERMISSOES_POR_PERFIL[perfil];
  if (regra.acessoIrrestrito) {
    return true;
  }

  const pathNormalizado = normalizarPathname(pathname);
  return regra.rotasPermitidas.some((rotaPermitida) =>
    rotaCorrespondeAoPrefixo(pathNormalizado, rotaPermitida)
  );
}

export function obterItensMenuPermitidos(
  perfil: PerfilUsuario | null
): ItemMenuNavegacao[] {
  if (!perfil) {
    return [];
  }

  const regra = PERMISSOES_POR_PERFIL[perfil];
  if (regra.acessoIrrestrito) {
    return [...ITENS_NAVEGACAO_SIDEBAR];
  }

  const permitidos = new Set<ItemMenuId>(regra.itensMenu);
  return ITENS_NAVEGACAO_SIDEBAR.filter((item) => permitidos.has(item.id));
}

export function usuarioPodeCriarExecucao(perfil: PerfilUsuario | null): boolean {
  if (!perfil) {
    return false;
  }
  return PERMISSOES_POR_PERFIL[perfil].podeCriarExecucao;
}
