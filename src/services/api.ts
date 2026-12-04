import axios from "axios";
import secureLocalStorage from "react-secure-storage";

const urlApiAmbiente = process.env.NEXT_PUBLIC_API_URL?.trim();

export const apiLocal =
    (urlApiAmbiente && urlApiAmbiente.length > 0
        ? urlApiAmbiente
        : "http://localhost:5044/api/"
    ).replace(/\/+$/, "") + "/";

// criar um endereco da API dentro do axios
export const api = axios.create({
    baseURL: apiLocal
})

api.interceptors.request.use((config) => {
    const token = secureLocalStorage.getItem("Token");

    if(token){
        config.headers.Authorization = "Bearer " + token;
    }

    return config;
});

export type EsquemaUrlAbsoluta = "http://" | "https://" | "data:" | "blob:";
export type UrlAbsoluta = `${EsquemaUrlAbsoluta}${string}`;
export type UrlEvidenciaEntrada = string | null | undefined;

export function ehUrlAbsoluta(valor: string): valor is UrlAbsoluta {
    return /^(https?:|data:|blob:)/i.test(valor);
}

/**
 * Retorna a origem HTTP base da API (ex: "http://localhost:5044").
 */
export function obterOrigemApi(): string {
    const base = api.defaults.baseURL || apiLocal;
    try {
        return new URL(base).origin;
    } catch {
        return apiLocal.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
    }
}

/**
 * Converte caminhos relativos de evidências/mídias (ex: "/evidencias/12/tc_01_depois.png")
 * em URLs absolutas apontando para a origem do servidor da API.
 */
export function resolverUrlEvidencia(
    url: UrlEvidenciaEntrada
): UrlAbsoluta | string | undefined {
    if (typeof url !== "string") return undefined;
    const limpa = url.trim();
    if (!limpa) return undefined;

    if (ehUrlAbsoluta(limpa)) {
        return limpa;
    }

    const origem = obterOrigemApi();
    if (!origem) return limpa;

    return limpa.startsWith("/") ? `${origem}${limpa}` : `${origem}/${limpa}`;
}