import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import type { Usuario } from "@/@types/usuario";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import CardsTestes from "@/components/card/card2";
import FiltroPesquisa, {
  type DadosFiltro,
} from "@/components/filtroPesquisa/filtroPesquisa";
import type { OpcaoSelect } from "@/components/select/select";
import Lista from "@/components/lista/lista";
import { useHistorico } from "@/hooks/useHistorico";
import {
  converterFiltrosHistoricoParaApi,
  extrairFiltrosLocaisHistorico,
} from "@/services/historicoService";
import { UsuarioService } from "@/services/usuarioService";
import styles from "./historicoTeste.module.css";

const OPCOES_TIPO_BASE: OpcaoSelect[] = [
  { valor: "todos", texto: "Todos os Tipos" },
  { valor: "web", texto: "Web" },
  { valor: "api", texto: "API" },
];

const OPCOES_STATUS_HISTORICO: OpcaoSelect[] = [
  { valor: "todos", texto: "Todos os status" },
  { valor: "sucesso", texto: "Sucesso / Aprovado" },
  { valor: "falho", texto: "Falho" },
  { valor: "em_execucao", texto: "Em execução" },
];

const OPCOES_PERIODO_HISTORICO: OpcaoSelect[] = [
  { valor: "todos", texto: "Todo o período" },
  { valor: "30dias", texto: "Últimos 30 dias" },
  { valor: "7dias", texto: "Últimos 7 dias" },
  { valor: "hoje", texto: "Hoje" },
];

export default function HistoricoTeste() {
  const {
    projetosDisponiveis,
    responsaveisDisponiveis,
    tiposDisponiveis,
    buscarHistorico,
  } = useHistorico({ carregarAutomaticamente: false });

  const [usuariosSistema, setUsuariosSistema] = useState<Usuario[]>([]);

  useEffect(() => {
    let ativo = true;

    async function carregarUsuariosFiltro() {
      try {
        const lista = await UsuarioService.listar();
        if (ativo) {
          setUsuariosSistema(lista);
        }
      } catch {
        // Fallback silencioso: mantém apenas os executores vindos do histórico
      }
    }

    void carregarUsuariosFiltro();

    return () => {
      ativo = false;
    };
  }, []);

  const opcoesProjeto = useMemo<OpcaoSelect[]>(
    () => [
      { valor: "todos", texto: "Todos os Projetos" },
      ...projetosDisponiveis,
    ],
    [projetosDisponiveis]
  );

  const opcoesTipo = useMemo<OpcaoSelect[]>(() => {
    const mapa = new Map<string, string>();
    OPCOES_TIPO_BASE.forEach((op) => mapa.set(op.valor, op.texto));
    tiposDisponiveis.forEach((op) => {
      if (!mapa.has(op.valor)) {
        mapa.set(op.valor, op.texto);
      }
    });
    return Array.from(mapa.entries()).map(([valor, texto]) => ({
      valor,
      texto,
    }));
  }, [tiposDisponiveis]);

  const opcoesResponsavel = useMemo<OpcaoSelect[]>(() => {
    const mapa = new Map<string, string>();

    responsaveisDisponiveis.forEach((op) => {
      mapa.set(op.valor, op.texto);
    });

    usuariosSistema.forEach((usuario) => {
      if (usuario.id && usuario.nome?.trim()) {
        mapa.set(usuario.id, usuario.nome.trim());
      }
    });

    const opcoesOrdenadas = Array.from(mapa.entries())
      .map(([valor, texto]) => ({ valor, texto }))
      .sort((a, b) => a.texto.localeCompare(b.texto, "pt-BR"));

    return [
      { valor: "nenhum", texto: "Nenhum selecionado" },
      ...opcoesOrdenadas,
    ];
  }, [responsaveisDisponiveis, usuariosSistema]);

  const handleBuscarHistorico = (filtrosFormulario: DadosFiltro) => {
    const filtrosApi = converterFiltrosHistoricoParaApi(filtrosFormulario);
    const filtrosLocais = extrairFiltrosLocaisHistorico(filtrosFormulario);
    void buscarHistorico(filtrosApi, filtrosLocais);
  };

  return (
    <>
      <Head>
        <title>Histórico de Testes | Qore Analytics</title>
      </Head>

      <AppLayout maxWidth="1520px" containerClassName={styles.container}>
        {/* 1. Cabeçalho Superior com Título e Ações */}
        <header className={styles.superior}>
          <div className={styles.superiorTexto}>
            <h1 className={styles.titulo}>Histórico de Testes</h1>
          </div>
          <div className={styles.botoes}>
            <div className={styles.containerBotao}>
              <Botao texto="Nova Execução" tamanho="compacto" />
            </div>
          </div>
        </header>

        {/* 2. Cards de Métricas de Testes (4 Colunas Fluidas) */}
        <CardsTestes />

        {/* 3. Filtro de Pesquisa (Barra 100px com campos proporcionais) */}
        <FiltroPesquisa
          opcoesProjeto={opcoesProjeto}
          opcoesTipo={opcoesTipo}
          opcoesStatus={OPCOES_STATUS_HISTORICO}
          opcoesPeriodo={OPCOES_PERIODO_HISTORICO}
          opcoesResponsavel={opcoesResponsavel}
          onBuscar={handleBuscarHistorico}
        />

        {/* 4. Tabela de Listagem de Execuções */}
        <Lista page="listaHistorico" />
      </AppLayout>
    </>
  );
}
