import styles from "./caminhoResponse.module.css";

export default function CaminhoResponse() {
  return (
    <div className={styles.container}>
      <p className={styles.texto}>Caminho</p>
      <hr className={styles.linha} />
    </div>
  );
}