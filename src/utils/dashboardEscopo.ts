import type { ProjetoEscopoDashboard } from "@/@types/dashboard";

type TuplaProjetoEscopo = [number, number | null, string];

const LISTA_PROJETOS_VAZIA: ProjetoEscopoDashboard[] = [];

const parseInteiroPositivo = (valor: unknown): number | null => {
  if (typeof valor === "number" && Number.isInteger(valor) && valor > 0) {
    return valor;
  }
  return null;
};

/**
 * Normaliza, deduplica e ordena projetos válidos para geração de chave determinística.
 */
export function serializarProjetosEscopo(
  projetosEscopo?: ProjetoEscopoDashboard[]
): string {
  if (!Array.isArray(projetosEscopo) || projetosEscopo.length === 0) {
    return "";
  }

  const mapaPorId = new Map<number, ProjetoEscopoDashboard>();

  for (const item of projetosEscopo) {
    const id = parseInteiroPositivo(item?.id);
    if (id === null || mapaPorId.has(id)) {
      continue;
    }

    mapaPorId.set(id, {
      id,
      nome: item.nome?.trim() || undefined,
      empresaId: parseInteiroPositivo(item.empresaId),
    });
  }

  if (mapaPorId.size === 0) {
    return "";
  }

  const tuplas: TuplaProjetoEscopo[] = Array.from(mapaPorId.values())
    .sort((a, b) => a.id - b.id)
    .map((projeto) => [
      projeto.id,
      projeto.empresaId ?? null,
      projeto.nome ?? "",
    ]);

  return JSON.stringify(tuplas);
}

/**
 * Reconstrói a lista normalizada de projetos a partir da representação serializada.
 */
export function desserializarProjetosEscopo(
  serializado: string
): ProjetoEscopoDashboard[] {
  if (!serializado) {
    return LISTA_PROJETOS_VAZIA;
  }

  try {
    const parsed = JSON.parse(serializado) as TuplaProjetoEscopo[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return LISTA_PROJETOS_VAZIA;
    }

    return parsed.map(([id, empresaId, nome]) => ({
      id,
      empresaId: empresaId ?? null,
      ...(nome ? { nome } : {}),
    }));
  } catch {
    return LISTA_PROJETOS_VAZIA;
  }
}

/**
 * Gera uma chave compacta e determinística de IDs/empresas para cache e dependências.
 */
export function gerarChaveProjetosEscopo(
  projetos: ProjetoEscopoDashboard[]
): string {
  return projetos
    .map((projeto) => `${projeto.id}:${projeto.empresaId ?? 0}`)
    .join(",");
}

export type ResultadoPorProjeto<T> = {
  projeto: ProjetoEscopoDashboard;
  resultado: T;
};

/**
 * Executa consultas em paralelo para todos os projetos do escopo e tolera falhas parciais.
 */
export async function consultarPorProjetosEscopo<T>(
  projetos: ProjetoEscopoDashboard[],
  consultar: (projeto: ProjetoEscopoDashboard) => Promise<T>
): Promise<Array<ResultadoPorProjeto<T>>> {
  const respostas = await Promise.allSettled(
    projetos.map((projeto) => consultar(projeto))
  );

  const sucessos: Array<ResultadoPorProjeto<T>> = [];
  let primeiroErro: unknown = null;

  respostas.forEach((resposta, indice) => {
    const projeto = projetos[indice];
    if (resposta.status === "fulfilled") {
      sucessos.push({ projeto, resultado: resposta.value });
      return;
    }

    if (primeiroErro === null) {
      primeiroErro = resposta.reason;
    }
    console.warn(
      `Falha ao consultar dados do projeto ${projeto.id} no Dashboard:`,
      resposta.reason
    );
  });

  if (sucessos.length === 0 && primeiroErro !== null) {
    throw primeiroErro;
  }

  return sucessos;
}

