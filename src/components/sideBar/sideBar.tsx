import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import styles from "./sideBar.module.css";
import ModalPerfil from "../ModalPerfil/ModalPerfil";
import { useSessaoUsuario } from "@/contexts/SessaoContext";
import {
  normalizarCargo,
  obterItensMenuPermitidos,
} from "@/services/permissoes";

export type SideBarProps = {
  expandida?: boolean;
  onExpandidaChange?: (expandida: boolean) => void;
  avatarUrl?: string;
  nomeUsuario?: string;
  cargoUsuario?: string;
  aberto?: boolean;
  onFechar?: () => void;
};

const obterIniciais = (nome: string) => {
  const nomeLimpo = nome.trim();
  if (!nomeLimpo) return "QA";
  const partes = nomeLimpo.split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
};

export default function SideBar({
  expandida,
  onExpandidaChange,
  avatarUrl,
  nomeUsuario = "",
  cargoUsuario = "",
  aberto,
  onFechar,
}: SideBarProps) {
  const router = useRouter();
  const { usuario, perfil, carregando, atualizarSessao } = useSessaoUsuario();
  const [expandidaInterna, setExpandidaInterna] = useState(false);
  const [fixada, setFixada] = useState(false);
  const [menuMobileAbertoInterno, setMenuMobileAbertoInterno] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  const estaExpandida = expandida !== undefined ? expandida : expandidaInterna;
  const menuMobileAberto =
    aberto !== undefined ? aberto : menuMobileAbertoInterno;

  const fecharMenuMobile = () => {
    if (aberto === undefined) {
      setMenuMobileAbertoInterno(false);
    }
    onFechar?.();
  };

  const alternarMenuMobile = () => {
    if (menuMobileAberto) {
      fecharMenuMobile();
    } else if (aberto === undefined) {
      setMenuMobileAbertoInterno(true);
    }
  };

  const perfilEfetivo = perfil ?? normalizarCargo(cargoUsuario);

  const definirExpandida = (novoValor: boolean) => {
    if (expandida === undefined) {
      setExpandidaInterna(novoValor);
    }
    onExpandidaChange?.(novoValor);
  };

  const handleMouseEnter = () => {
    if (!fixada) {
      definirExpandida(true);
    }
  };

  const handleMouseLeave = () => {
    if (!fixada) {
      definirExpandida(false);
    }
  };

  const handleAlternarFixacao = () => {
    const proximoEstado = !estaExpandida;
    setFixada(proximoEstado);
    definirExpandida(proximoEstado);
  };

  useEffect(() => {
    const handleRouteChange = () => {
      if (aberto === undefined) {
        setMenuMobileAbertoInterno(false);
      }
      onFechar?.();
    };

    router.events.on("routeChangeComplete", handleRouteChange);
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [aberto, onFechar, router.events]);

  const itensPermitidos = carregando
    ? []
    : obterItensMenuPermitidos(perfilEfetivo);

  const nome = usuario?.nome || nomeUsuario;
  const cargo = usuario?.cargoTexto || cargoUsuario;
  const nomeExibicao = nome || (carregando ? "Carregando..." : "Usuário");
  const cargoExibicao = cargo || (carregando ? "" : "Cargo não informado");
  const fotoExibicao = usuario?.pathFoto || avatarUrl;

  return (
    <>
      {/* Barra fixa no topo exclusiva do Mobile */}
      <header className={styles.mobileHeader}>
        <div className={styles.mobileMarca}>
          <img
            src="/imgs/LogoMinimalista.png"
            alt="Qore Analytics"
            className={styles.logoImg}
          />
          <span className={styles.marcaTexto}>Qore QA</span>
        </div>

        <button
          type="button"
          className={styles.btnHamburguer}
          onClick={alternarMenuMobile}
          aria-label={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuMobileAberto}
        >
          {menuMobileAberto ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Overlay escuro abaixo do menu quando aberto no mobile */}
      {menuMobileAberto && (
        <div
          className={styles.overlayMobile}
          onClick={fecharMenuMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${styles.sideBar} ${estaExpandida ? styles.expandida : ""} ${menuMobileAberto ? styles.mobileAberta : ""
          }`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        aria-label="Barra lateral de navegação"
      >
        <div className={styles.parteSuperior}>
          <div className={styles.topoCabecalho}>
            <div className={styles.logoContainer}>
              <img
                src="/imgs/LogoMinimalista.png"
                alt="Qore Analytics"
                className={styles.logoImg}
              />
            </div>

            <div className={styles.topoExpandido}>
              <span className={styles.marcaTexto}>Qore QA</span>
              <button
                type="button"
                className={styles.btnAlternar}
                onClick={handleAlternarFixacao}
                title={
                  fixada ? "Recolher barra lateral" : "Fixar barra lateral"
                }
                aria-label={
                  fixada ? "Recolher barra lateral" : "Fixar barra lateral"
                }
                aria-pressed={fixada}
              >
                {fixada ? (
                  <PanelLeftClose size={16} />
                ) : (
                  <PanelLeftOpen size={16} />
                )}
              </button>
            </div>
          </div>

          <nav className={styles.navegacao}>
            {itensPermitidos.map((item) => {
              const ehAtivo =
                item.href !== "#" && router.pathname === item.href;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    if (item.href === "#") {
                      e.preventDefault();
                      return;
                    }
                    fecharMenuMobile();
                  }}
                  className={`${styles.link} ${ehAtivo ? styles.linkAtivo : ""
                    }`}
                  title={!estaExpandida ? item.label : undefined}
                >
                  <span className={styles.iconeWrapper} aria-hidden="true">
                    <i className={item.icone} />
                  </span>
                  <span className={styles.span}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          className={styles.containerPerfil}
          onClick={() => {
            fecharMenuMobile();
            setModalAberto(true);
          }}
        >
          <hr className={styles.linhaPerfil} />
          <a
            href="#perfil"
            onClick={(e) => e.preventDefault()}
            className={styles.perfilLink}
            title={!estaExpandida ? nomeExibicao : undefined}
          >
            <div className={styles.perfil}>
              {fotoExibicao ? (
                <img
                  src={fotoExibicao}
                  alt={nomeExibicao}
                  className={styles.avatarImg}
                />
              ) : (
                <span className={styles.avatarFallback} aria-hidden="true">
                  {obterIniciais(nome)}
                </span>
              )}
            </div>
            <div className={styles.informacoesPerfil}>
              <span className={styles.nomePerfil}>{nomeExibicao}</span>
              <span className={styles.cargoPerfil}>{cargoExibicao}</span>
            </div>
          </a>
        </div>
      </aside>
      <ModalPerfil
        aberto={modalAberto}
        onFechar={() => {
          setModalAberto(false);
          void atualizarSessao();
        }}
      />
    </>
  );
}