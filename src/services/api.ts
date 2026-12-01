import axios from "axios";
import secureLocalStorage from "react-secure-storage";

export const apiLocal = "http://localhost:5044/api/";

const apiRemota = "";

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