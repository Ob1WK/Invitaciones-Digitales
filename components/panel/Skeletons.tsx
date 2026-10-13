import s from './panel.module.css'

// Esqueletos de carga: muestran la forma de la página mientras llegan los datos.
const Bone = ({ className, style }: { className: string; style?: React.CSSProperties }) => <span className={`skeleton ${className}`} style={style} />

function Header() {
  return <div style={{ display: 'grid', gap: 12 }}>
    <Bone className={s.skelLine} style={{ width: 90, height: 10 }} />
    <Bone className={s.skelTitle} />
    <Bone className={s.skelLine} />
  </div>
}

export function OverviewSkeleton() {
  return <div className={s.page} aria-busy="true" aria-label="Cargando">
    <Header />
    <div className={s.grid2}><Bone className={s.skelCard} style={{ height: 180 }} /><Bone className={s.skelCard} style={{ height: 180 }} /></div>
    <div className={s.stats}>{[0, 1, 2, 3].map(i => <Bone key={i} className={s.skelCard} style={{ height: 96 }} />)}</div>
    <Bone className={s.skelTall} />
  </div>
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return <div className={s.page} aria-busy="true" aria-label="Cargando">
    <Header />
    <div className={s.stats}>{[0, 1, 2].map(i => <Bone key={i} className={s.skelCard} style={{ height: 96 }} />)}</div>
    <div className={s.card} style={{ display: 'grid', gap: 10 }}>
      <Bone className={s.skelRow} style={{ height: 40, width: 'min(380px, 100%)', borderRadius: 999 }} />
      {Array.from({ length: rows }, (_, i) => <Bone key={i} className={s.skelRow} />)}
    </div>
  </div>
}

export function GridSkeleton() {
  return <div className={s.page} aria-busy="true" aria-label="Cargando">
    <Header />
    <div className={s.giftGrid}>{Array.from({ length: 6 }, (_, i) => <Bone key={i} className={s.skelCard} style={{ height: 280 }} />)}</div>
  </div>
}

export function EditorSkeleton() {
  return <div className={`${s.page} ${s.pageWide}`} aria-busy="true" aria-label="Cargando editor">
    <Header />
    <div className={s.editorLayout}>
      <div style={{ display: 'grid', gap: 14 }}>
        <Bone className={s.skelRow} style={{ height: 36, width: '70%', borderRadius: 999 }} />
        <Bone className={s.skelTall} style={{ height: 420 }} />
        {[0, 1, 2, 3].map(i => <Bone key={i} className={s.skelRow} style={{ height: 72 }} />)}
      </div>
      <Bone className={s.skelTall} style={{ height: 'min(78vh, 820px)' }} />
    </div>
  </div>
}

export function DetailSkeleton() {
  return <div className={s.page} aria-busy="true" aria-label="Cargando">
    <Header />
    <div className={s.grid2}><Bone className={s.skelTall} style={{ height: 260 }} /><Bone className={s.skelTall} style={{ height: 260 }} /></div>
    <Bone className={s.skelTall} style={{ height: 200 }} />
  </div>
}
