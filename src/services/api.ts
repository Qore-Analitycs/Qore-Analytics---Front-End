import axios from "axios";
import secureLocalStorage from "react-secure-storage";

const URL_API_PADRAO_LOCAL = "http://localhost:5044/api/";

function ehHostLocal(hostname: string): boolean {
    const host = hostname.trim().toLowerCase();
    return (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "0.0.0.0" ||
        host === "[::1]" ||
        host.endsWith(".local")
    );
}

function ehEnderecoIp(hostname: string): boolean {
    const host = hostname.trim();
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":");
}

/**
 * Normaliza uma URL base da API (removendo colagens acidentais como "PORT=3000")
 * e garante barra final e sufixo "/api/" quando nenhum caminho foi informado.
 */
export function normalizarUrlBaseApi(bruta?: string | null): string | null {
    if (!bruta) return null;

    const limpa = bruta
        .trim()
        .replace(/^['"]+|['"]+$/g, "")
        .split(/\s+/)[0]
        .replace(/\/+(?:PORT|HOSTNAME|NODE_ENV|NEXT_)[A-Z0-9_]*=.*$/i, "")
        .trim();

    if (!limpa || !/^https?:\/\//i.test(limpa)) {
        return null;
    }

    try {
        const parsed = new URL(limpa);
        const caminhoLimpo = parsed.pathname.replace(/\/+/g, "/").replace(/\/+$/, "");
        const caminhoFinal = !caminhoLimpo ? "/api" : caminhoLimpo;
        return `${parsed.origin}${caminhoFinal}/`;
    } catch {
        return null;
    }
}

function urlCompativelComAmbienteAtual(urlNormalizada: string): boolean {
    if (typeof window === "undefined") {
        return true;
    }
    if (ehHostLocal(window.location.hostname)) {
        return true;
    }
    try {
        const hostDestino = new URL(urlNormalizada).hostname;
        return !ehHostLocal(hostDestino);
    } catch {
        return false;
    }
}

let urlApiRuntime: string | null = null;

export function obterUrlBaseApi(): string {
    if (urlApiRuntime && urlCompativelComAmbienteAtual(urlApiRuntime)) {
        return urlApiRuntime;
    }

    const urlBuild = normalizarUrlBaseApi(process.env.NEXT_PUBLIC_API_URL);
    if (urlBuild && urlCompativelComAmbienteAtual(urlBuild)) {
        return urlBuild;
    }

    if (typeof window !== "undefined" && !ehHostLocal(window.location.hostname)) {
        const protocolo = window.location.protocol || "https:";
        const hostAtual = window.location.hostname.trim();

        if (ehEnderecoIp(hostAtual)) {
            return `${protocolo}//${hostAtual}:8080/api/`;
        }

        const hostSemWww = hostAtual.replace(/^www\./i, "");
        const hostApi = /^api\./i.test(hostSemWww) ? hostSemWww : `api.${hostSemWww}`;
        return `${protocolo}//${hostApi}/api/`;
    }

    return URL_API_PADRAO_LOCAL;
}

export const apiLocal = obterUrlBaseApi();

// criar um endereco da API dentro do axios
export const api = axios.create({
    baseURL: apiLocal
});

if (typeof window !== "undefined") {
    void fetch("/api/runtime-config", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((dados: { apiUrl?: string } | null) => {
            const normalizada = normalizarUrlBaseApi(dados?.apiUrl);
            if (normalizada && urlCompativelComAmbienteAtual(normalizada)) {
                urlApiRuntime = normalizada;
                api.defaults.baseURL = normalizada;
            }
        })
        .catch(() => {
            // Mantém resolução síncrona já calculada em obterUrlBaseApi()
        });
}

api.interceptors.request.use((config) => {
    config.baseURL = obterUrlBaseApi();

    if (config.url && config.url.startsWith("/") && !config.url.startsWith("//")) {
        config.url = config.url.replace(/^\/+/, "");
    }

    const token = secureLocalStorage.getItem("Token");

    if (token) {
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
    const base = obterUrlBaseApi();
    try {
        return new URL(base).origin;
    } catch {
        return base.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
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