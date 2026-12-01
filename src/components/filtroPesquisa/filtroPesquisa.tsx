import { useState } from "react";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import Input from "@/components/input/input";
import Select, { OpcaoSelect } from "@/components/select/select";
import Botao from "@/components/botao/botao";
import styles from "./filtroPesquisa.module.css";

export type FiltroVariante = "padrao" | "usuarios";

export type DadosFiltro = {
    busca: string;
    tipo?: string;
    status: string;
    periodo?: string;
    responsavel?: string;
    cargo?: string;
    empresa?: string;
};

type FiltroPesquisaProps = {
    variante?: FiltroVariante;
    opcoesTipo?: OpcaoSelect[];
    opcoesStatus?: OpcaoSelect[];
    opcoesPeriodo?: OpcaoSelect[];
    opcoesResponsavel?: OpcaoSelect[];
    opcoesCargo?: OpcaoSelect[];
    opcoesEmpresa?: OpcaoSelect[];
    onBuscar?: (filtros: DadosFiltro) => void;
};

const FiltroPesquisa = ({
    variante = "padrao",
    opcoesTipo = [
        { valor: "todos", texto: "Todos os Tipos" },
        { valor: "web", texto: "Web" },
        { valor: "api", texto: "API" },
    ],
    opcoesStatus = [
        { valor: "todos", texto: "Todos os status" },
        { valor: "ativo", texto: "Ativo" },
        { valor: "inativo", texto: "Inativo" },
    ],
    opcoesPeriodo = [
        { valor: "30dias", texto: "Últimos 30 dias" },
        { valor: "7dias", texto: "Últimos 7 dias" },
        { valor: "hoje", texto: "Hoje" },
    ],
    opcoesResponsavel = [
        { valor: "nenhum", texto: "Nenhum selecionado" },
    ],
    opcoesCargo = [
        { valor: "todos", texto: "Todos os Cargos" },
        { valor: "techlead", texto: "Tech Lead" },
        { valor: "dev", texto: "Desenvolvedor" },
        { valor: "qa", texto: "QA" },
    ],
    opcoesEmpresa = [
        { valor: "nenhuma", texto: "Nenhuma selecionada" },
    ],
    onBuscar,
}: FiltroPesquisaProps) => {
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("");
    const [status, setStatus] = useState("");
    const [periodo, setPeriodo] = useState("");
    const [responsavel, setResponsavel] = useState("");
    const [cargo, setCargo] = useState("");
    const [empresa, setEmpresa] = useState("");
    const [painelAberto, setPainelAberto] = useState(false);

    const handleBuscar = () => {
        setPainelAberto(false);
        if (!onBuscar) return;

        if (variante === "usuarios") {
            onBuscar({
                busca,
                cargo,
                status,
                empresa,
            });
        } else {
            onBuscar({
                busca,
                tipo,
                status,
                periodo,
                responsavel,
            });
        }
    };

    const ehVarianteUsuarios = variante === "usuarios";

    return (
        <>
            <div className={styles.container}>
                {/* 1. Input de Busca Rápida*/}
                <div
                    className={`${
                        ehVarianteUsuarios ? styles.campoBuscaLargo : styles.campo
                    } ${styles.campoBusca}`}
                >
                    <div className={styles.inputComQuadrado}>
                        <Input
                            label="BUSCA RÁPIDA"
                            placeholder="Buscar..."
                            icone={faMagnifyingGlass}
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                        />
                        <button
                            type="button"
                            className={styles.quadradoLaranja}
                            onClick={() => setPainelAberto(true)}
                            aria-label="Abrir filtros avançados"
                        >
                            <i className="fa-solid fa-list" aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <div className={styles.campoBusca}>

                </div>

                {ehVarianteUsuarios ? (
                    <>
                        {/* Variante 2 (Imagem Nova): CARGO + STATUS + EMPRESA */}
                        <div className={styles.campo}>
                            <Select
                                label="CARGO"
                                placeholder="Todos os Cargos"
                                opcoes={opcoesCargo}
                                valor={cargo}
                                onChange={(valor) => setCargo(valor)}
                            />
                        </div>

                        <div className={styles.campo}>
                            <Select
                                label="STATUS"
                                placeholder="Todos os status"
                                opcoes={opcoesStatus}
                                valor={status}
                                onChange={(valor) => setStatus(valor)}
                            />
                        </div>

                        <div className={styles.campo}>
                            <Select
                                label="EMPRESA"
                                placeholder="Nenhuma selecionada"
                                opcoes={opcoesEmpresa}
                                valor={empresa}
                                onChange={(valor) => setEmpresa(valor)}
                            />
                        </div>
                    </>
                ) : (
                    <>
                        {/* Variante 1 (Padrão): TIPO + STATUS + PERIODO + RESPONSAVEL */}
                        <div className={styles.campo}>
                            <Select
                                label="TIPO"
                                placeholder="Todos os Tipos"
                                opcoes={opcoesTipo}
                                valor={tipo}
                                onChange={(valor) => setTipo(valor)}
                            />
                        </div>

                        <div className={styles.campo}>
                            <Select
                                label="STATUS"
                                placeholder="Todos os status"
                                opcoes={opcoesStatus}
                                valor={status}
                                onChange={(valor) => setStatus(valor)}
                            />
                        </div>

                        <div className={styles.campo}>
                            <Select
                                label="PERIODO"
                                placeholder="Últimos 30 dias"
                                opcoes={opcoesPeriodo}
                                valor={periodo}
                                onChange={(valor) => setPeriodo(valor)}
                            />
                        </div>

                        <div className={styles.campo}>
                            <Select
                                label="RESPONSAVEL"
                                placeholder="Nenhum selecionado"
                                opcoes={opcoesResponsavel}
                                valor={responsavel}
                                onChange={(valor) => setResponsavel(valor)}
                            />
                        </div>
                    </>
                )}

                {/* Botão Buscar */}
                <div className={styles.areaBotao}>
                    <Botao
                        variante="laranja"
                        texto="Buscar"
                        onPress={handleBuscar}
                    />
                </div>
            </div>







            {painelAberto && (
                <div
                    className={styles.overlayInferior}
                    onClick={() => setPainelAberto(false)}
                >
                    <div
                        className={styles.painelInferior}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Conteúdo do quadrado inferior entra aqui */}
                        {/* <p className={styles.testeInferior}>Teste</p> */}
                        {/* <div className={styles.campo}>
                            <Select .... />
                        </div> */}
                        <div className={styles.listaCamposPainel}>
                            {ehVarianteUsuarios ? (
                                <>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="CARGO"
                                            placeholder="Todos os Cargos"
                                            opcoes={opcoesCargo}
                                            valor={cargo}
                                            onChange={(valor) => setCargo(valor)}
                                        />
                                    </div>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="STATUS"
                                            placeholder="Todos os status"
                                            opcoes={opcoesStatus}
                                            valor={status}
                                            onChange={(valor) => setStatus(valor)}
                                        />
                                    </div>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="EMPRESA"
                                            placeholder="Nenhuma selecionada"
                                            opcoes={opcoesEmpresa}
                                            valor={empresa}
                                            onChange={(valor) => setEmpresa(valor)}
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="TIPO"
                                            placeholder="Todos os Tipos"
                                            opcoes={opcoesTipo}
                                            valor={tipo}
                                            onChange={(valor) => setTipo(valor)}
                                        />
                                    </div>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="STATUS"
                                            placeholder="Todos os status"
                                            opcoes={opcoesStatus}
                                            valor={status}
                                            onChange={(valor) => setStatus(valor)}
                                        />
                                    </div>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="PERIODO"
                                            placeholder="Últimos 30 dias"
                                            opcoes={opcoesPeriodo}
                                            valor={periodo}
                                            onChange={(valor) => setPeriodo(valor)}
                                        />
                                    </div>
                                    <div className={styles.campoPainel}>
                                        <Select
                                            label="RESPONSAVEL"
                                            placeholder="Nenhum selecionado"
                                            opcoes={opcoesResponsavel}
                                            valor={responsavel}
                                            onChange={(valor) => setResponsavel(valor)}
                                        />
                                    </div>
                                </>
                            )}

                            <div className={styles.botaoPainel}>
                                <Botao
                                    variante="laranja"
                                    texto="Buscar"
                                    onPress={handleBuscar}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FiltroPesquisa;
