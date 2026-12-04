import React, { useMemo } from "react";
import type { HistoricoExecucao } from "@/@types/historico";
import { useMetricasTestes } from "@/hooks/useMetricasTestes";
import CardTeste, { CardTesteProps } from "./cardTeste";
import styles from "./card2.module.css";

export { CardTeste };
export type { CardTesteProps };

type CardsTestesGridProps = {
  cards?: CardTesteProps[];
  itens?: HistoricoExecucao[];
  carregando?: boolean;
  className?: string;
};

export default function CardsTestes({
  cards,
  itens,
  carregando: carregandoExterno,
  className = "",
}: CardsTestesGridProps) {
  const { metricas, carregando } = useMetricasTestes({
    itens,
    carregando: carregandoExterno,
  });

  const cardsRenderizados = useMemo<CardTesteProps[]>(() => {
    if (cards) return cards;

    const placeholder = carregando && metricas.totalTestesExecutados === 0;

    return [
      {
        title: "Total de Testes Executados",
        value: placeholder ? "..." : metricas.totalFormatado,
        icon: <i className="fa-solid fa-list-ul" />,
        variant: "laranja",
      },
      {
        title: "Testes Aprovados",
        value: placeholder ? "..." : metricas.aprovadosFormatado,
        icon: <i className="fa-solid fa-check" />,
        variant: "verde",
      },
      {
        title: "Falhas Detectadas",
        value: placeholder ? "..." : metricas.falhasFormatado,
        icon: <i className="fa-solid fa-bug" />,
        variant: "vermelho",
      },
      {
        title: "Cobertura de Código",
        value: placeholder ? "..." : metricas.coberturaFormatada,
        icon: <i className="fa-solid fa-shield-halved" />,
        variant: "azul",
      },
    ];
  }, [cards, carregando, metricas]);

  return (
    <section
      className={`${styles.gradeCards} ${className}`.trim()}
      aria-label="Indicadores de Testes"
    >
      {cardsRenderizados.map((item, index) => (
        <CardTeste
          key={`${item.title || item.titulo || "card-teste"}-${index}`}
          {...item}
        />
      ))}
    </section>
  );
}
