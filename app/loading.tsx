import styles from './loading.module.css'

export default function Loading() {
  return <div className={styles.loading}>
    <span className={styles.status} role="status">페이지를 불러오는 중이에요.</span>
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet="/book-open.webp"/>
      <img className={styles.book} src="/book-turn.webp" alt="" width="192" height="120"/>
    </picture>
  </div>
}
