import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import type { Usuario } from "@/@types/usuario";
import AppLayout from "@/components/layout/AppLayout";
import Botao from "@/components/botao/botao";
import CardsTestes from "@/components/card/card2";
import FiltroPesquisa, {
  type DadosFiltro,
} from "@/components/filtroPesquisa/filtroPesquisa";
import type { OpcaoSelect } from "@/components/select/select";
import Lista from "@/components/lista/lista";
import { useSessaoUsuario } from "@/contexts/SessaoContext";
import { useHistorico } from "@/hooks/useHistorico";
import {
  converterFiltrosHistoricoParaApi,
  extrairFiltrosLocaisHistorico,
} from "@/services/historicoService";
import { UsuarioService } from "@/services/usuarioService";
import { usuarioPodeCriarExecucao } from "@/services/permissoes";
import styles from "./historicoTeste.module.css";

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
  const router = useRouter();
  const { perfil } = useSessaoUsuario();
  const podeCriarExecucao = usuarioPodeCriarExecucao(perfil);
  const {
    historico,
    carregando,
    erro,
    projetosDisponiveis,
    responsaveisDisponiveis,
    buscarHistorico,
  } = useHistorico();

  const [usuariosSistema, setUsuariosSistema] = useState<Usuario[]>([]);

  useEffect(() => {
    let ativo = true;

    async function carregarUsuariosFiltro() {
      try {
        const resposta = await UsuarioService.listar({ tamanhoPagina: 100 });
        if (ativo) {
          setUsuariosSistema(resposta.itens ?? []);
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
    [projetosDisponiveis],
  );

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
        <header className={styles.superior}>
          <div className={styles.superiorTexto}>
            <h1 className={styles.titulo}>Histórico de Testes</h1>
          </div>
              {podeCriarExecucao && (
                <div className={styles.botoes}>
                  <div className={styles.containerBotao}>
                    <Botao
                      texto="Nova Execução"
                      tamanho="compacto"
                      onPress={() => void router.push("/criacaoDeTeste")}
                    />
                  </div>
                </div>
          )}
        </header>

        <CardsTestes itens={historico} carregando={carregando} />

        <FiltroPesquisa
          opcoesProjeto={opcoesProjeto}
          opcoesStatus={OPCOES_STATUS_HISTORICO}
          opcoesPeriodo={OPCOES_PERIODO_HISTORICO}
          opcoesResponsavel={opcoesResponsavel}
          onBuscar={handleBuscarHistorico}
        />

        <Lista
          page="listaHistorico"
          historico={historico}
          carregando={carregando}
          erro={erro}
        />
      </AppLayout>
    </>
  );
}