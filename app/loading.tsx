import {Frame} from './frame'
import styles from './loading.module.css'

export default function Loading() {
  return <Frame>
    <div className={styles.loading}>
      <span className={styles.status} role="status">페이지를 불러오는 중이에요.</span>
      <div className={styles.book} aria-hidden="true">
        <span className={styles.leftPage}/>
        <span className={styles.rightPage}/>
        <span className={styles.turningPage}/>
      </div>
    </div>
  </Frame>
}
