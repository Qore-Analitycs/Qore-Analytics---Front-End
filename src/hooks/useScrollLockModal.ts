import { useEffect } from "react";

let contadorModaisAbertos = 0;

let snapshotEstiloOriginal: {
  bodyOverflow: string;
  htmlOverflow: string;
  bodyPaddingRight: string;
  modalAbertoDataset: string | undefined;
} | null = null;

/**
 * Bloqueia o scroll da página ao fundo (html e body) enquanto houver ao menos um modal ativo.
 * Mantém contagem de referências para restaurar os estilos originais somente ao fechar o último modal empilhado.
 */
export function useScrollLockModal(ativo: boolean): void {
  useEffect(() => {
    if (
      !ativo ||
      typeof window === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }

    if (contadorModaisAbertos === 0) {
      const body = document.body;
      const html = document.documentElement;
      const larguraScrollbar = window.innerWidth - html.clientWidth;

      snapshotEstiloOriginal = {
        bodyOverflow: body.style.overflow,
        htmlOverflow: html.style.overflow,
        bodyPaddingRight: body.style.paddingRight,
        modalAbertoDataset: body.dataset.modalAberto,
      };

      if (larguraScrollbar > 0) {
        const paddingAtual = Number.parseFloat(
          window.getComputedStyle(body).paddingRight || "0"
        );
        const paddingBase = Number.isFinite(paddingAtual) ? paddingAtual : 0;
        body.style.paddingRight = `${paddingBase + larguraScrollbar}px`;
      }

      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      body.dataset.modalAberto = "true";
    }

    contadorModaisAbertos += 1;

    return () => {
      contadorModaisAbertos = Math.max(0, contadorModaisAbertos - 1);

      if (contadorModaisAbertos === 0 && snapshotEstiloOriginal) {
        const body = document.body;
        const html = document.documentElement;

        body.style.overflow = snapshotEstiloOriginal.bodyOverflow;
        html.style.overflow = snapshotEstiloOriginal.htmlOverflow;
        body.style.paddingRight = snapshotEstiloOriginal.bodyPaddingRight;

        if (snapshotEstiloOriginal.modalAbertoDataset === undefined) {
          delete body.dataset.modalAberto;
        } else {
          body.dataset.modalAberto = snapshotEstiloOriginal.modalAbertoDataset;
        }

        snapshotEstiloOriginal = null;
      }
    };
  }, [ativo]);
}
