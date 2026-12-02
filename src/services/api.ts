import axios from "axios";
import secureLocalStorage from "react-secure-storage";

export const apiLocal = "http://localhost:5044/api/";

const apiRemota = "";

// criar um endereco da API dentro do axios
export const api = axios.create({
    baseURL: apiLocal
})

//Simulacao da resposta API
api.interceptors.request.use((config) => {
    const token = secureLocalStorage.getItem("Token");

    if (token) {
        config.headers.Authorization = "Bearer " + token;
    }

    return config;
});

if (process.env.NODE_ENV === "development") {
    api.interceptors.response.use(
        (response) => response,
        (error) => {
            const semRespostaServidor =
                axios.isAxiosError(error) &&
                (!error.response || error.code === "ERR_NETWORK");

            if (semRespostaServidor) {
                const url = error.config?.url ?? "";

                if (url.includes("usuarios")) {
                    return Promise.resolve({
                        data: {
                            porCargo: [],
                            itens: [],
                            totalItens: 0,
                            paginaAtual: 1,
                            totalPaginas: 1,
                        },
                        status: 200,
                        statusText: "OK (Mock Dev)",
                        headers: {},
                        config: error.config!,
                    });
                }

                if (url.includes("Projeto")) {
                    return Promise.resolve({
                        data: {
                            itens: [],
                            pagina: 1,
                            tamanhoPagina: 10,
                            totalItens: 0,
                            totalPaginas: 1,
                        },
                        status: 200,
                        statusText: "OK (Mock Dev)",
                        headers: {},
                        config: error.config!,
                    });
                }

                if (url.includes("Autenticacao/me")) {
                    return Promise.resolve({
                        data: null,
                        status: 200,
                        statusText: "OK (Mock Dev)",
                        headers: {},
                        config: error.config!,
                    });
                }

                return Promise.resolve({
                    data: [],
                    status: 200,
                    statusText: "OK (Mock Dev)",
                    headers: {},
                    config: error.config!,
                });
            }

            return Promise.reject(error);
        }
    );
}

// api.interceptors.request.use((config) => {
//     const token = secureLocalStorage.getItem("Token");

//     if(token){
//         config.headers.Authorization = "Bearer " + token;
//     }

//     return config;
// });