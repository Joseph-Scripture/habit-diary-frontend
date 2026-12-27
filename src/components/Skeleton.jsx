import AuthLayout from './AuthLayout.jsx'
import { useI18n } from '../lib/i18n.jsx'

export function Skeleton({ w = '100%', h = 12, r = 8, className = '', style }) {
  return (
    <span
      className={`skeleton ${className}`}
      style={{ width: w, height: h, borderRadius: r, ...style }}
      aria-hidden="true"
    />
  )
}

export function SkeletonRegion({ label, className = '', children }) {
  return (
    <div className={`skeleton-region ${className}`} role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

function SkeletonTopbar() {
  return (
    <div className="page-topbar">
      <div className="skeleton-stack">
        <Skeleton w={240} h={12} r={99} />
        <Skeleton w={300} h={28} r={8} />
        <Skeleton w={260} h={14} r={99} />
      </div>
      <div className="top-actions">
        <Skeleton w={86} h={42} r={10} />
        <Skeleton w={124} h={42} r={10} />
      </div>
    </div>
  )
}

function SkeletonHero() {
  return (
    <div className="hero hero-skeleton">
      <Skeleton w={82} h={82} r={999} className="skeleton-ring" />
      <div className="skeleton-stack skeleton-grow">
        <Skeleton w={180} h={18} />
        <Skeleton w="72%" h={13} r={99} />
        <div className="skeleton-row">
          <Skeleton w={128} h={14} r={99} />
          <Skeleton w={116} h={14} r={99} />
          <Skeleton w={140} h={14} r={99} />
        </div>
      </div>
    </div>
  )
}

function SkeletonHabitCard() {
  return (
    <div className="habit habit-skeleton">
      <Skeleton w={42} h={42} r={12} className="skeleton-habit-icon" />
      <div className="skeleton-stack skeleton-grow">
        <Skeleton w="42%" h={15} />
        <Skeleton w="58%" h={12} r={99} />
        <Skeleton w="100%" h={5} r={99} />
      </div>
      <div className="skeleton-row">
        <Skeleton w={96} h={40} r={10} />
        <Skeleton w={48} h={40} r={10} />
      </div>
    </div>
  )
}

function SkeletonSideCard({ rows = 3 }) {
  return (
    <div className="card skeleton-card">
      <div className="card-head">
        <Skeleton w={140} h={15} />
        <Skeleton w={62} h={12} r={99} />
      </div>
      <div className="skeleton-stack">
        {Array.from({ length: rows }).map((_, i) => (
          <div className="skeleton-list-row" key={i}>
            <Skeleton w={34} h={34} r={10} />
            <div className="skeleton-stack skeleton-grow">
              <Skeleton w="66%" h={13} />
              <Skeleton w="44%" h={11} r={99} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TodayContentSkeleton() {
  return (
    <div className="page today-page today-skeleton">
      <SkeletonTopbar />
      <SkeletonHero />
      <div className="grid-main">
        <div>
          <div className="section-title">
            <Skeleton w={130} h={16} />
            <Skeleton w={160} h={12} r={99} />
          </div>
          <div className="stack">
            <SkeletonHabitCard />
            <SkeletonHabitCard />
            <SkeletonHabitCard />
            <SkeletonHabitCard />
          </div>
        </div>
        <div className="stack">
          <SkeletonSideCard rows={3} />
          <SkeletonSideCard rows={2} />
          <SkeletonSideCard rows={2} />
        </div>
      </div>
    </div>
  )
}

export function TodaySkeleton() {
  const { t } = useI18n()
  return (
    <SkeletonRegion label={t('loadingToday')}>
      <TodayContentSkeleton />
    </SkeletonRegion>
  )
}

export function AuthBootSkeleton() {
  const { t } = useI18n()
  return (
    <AuthLayout busy>
      <SkeletonRegion label={t('loadingAuth')}>
        <div className="auth-skeleton">
          <Skeleton w={44} h={44} r={13} />
          <Skeleton w="58%" h={26} r={8} />
          <Skeleton w="82%" h={14} r={99} />
          <div className="auth-skeleton-fields">
            <div className="skeleton-stack">
              <Skeleton w={96} h={12} r={99} />
              <Skeleton w="100%" h={44} r={10} />
            </div>
            <div className="skeleton-stack">
              <Skeleton w={76} h={12} r={99} />
              <Skeleton w="100%" h={44} r={10} />
            </div>
          </div>
          <Skeleton w="100%" h={48} r={12} />
          <Skeleton w="56%" h={13} r={99} className="skeleton-center" />
        </div>
      </SkeletonRegion>
    </AuthLayout>
  )
}

export function AppBootSkeleton() {
  const { t } = useI18n()
  return (
    <div className="app-shell app-boot-skeleton">
      <aside className="sidebar" aria-hidden="true">
        <div className="app-brand">
          <span className="brand-mark">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <span className="brand-name">{t('brand')}</span>
        </div>
        <div className="nav-label">
          <Skeleton w={72} h={10} r={99} />
        </div>
        <div className="nav">
          {Array.from({ length: 5 }).map((_, i) => (
            <div className="nav-skeleton-row" key={i}>
              <Skeleton w={18} h={18} r={6} />
              <Skeleton w={i === 4 ? 96 : 72 + i * 6} h={12} r={99} />
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <div className="nav-skeleton-user">
            <Skeleton w={36} h={36} r={999} />
            <div className="skeleton-stack skeleton-grow">
              <Skeleton w="70%" h={12} />
              <Skeleton w="90%" h={10} r={99} />
            </div>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <div className="mobile-shell-bar" aria-hidden="true">
          <div className="app-brand">
            <span className="brand-mark">
              <i className="fa-solid fa-chart-simple" />
            </span>
            <span className="brand-name">{t('brand')}</span>
          </div>
          <Skeleton w={72} h={34} r={9} />
        </div>
        <SkeletonRegion label={t('loadingApp')}>
          <TodayContentSkeleton />
        </SkeletonRegion>
      </div>
    </div>
  )
}

export function WorkspaceSkeleton({ label, variant = 'grid' }) {
  const { t } = useI18n()
  return (
    <SkeletonRegion label={label || t('loading')}>
      <div className="page workspace-skeleton">
        <SkeletonTopbar />
        {variant === 'grid' ? (
          <>
            <div className="summary-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div className="stat-card" key={i}>
                  <Skeleton w={38} h={38} r={11} />
                  <div className="skeleton-stack skeleton-grow">
                    <Skeleton w={42} h={18} />
                    <Skeleton w="72%" h={11} r={99} />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid-main">
              <div className="stack">
                <SkeletonHabitCard />
                <SkeletonHabitCard />
                <SkeletonHabitCard />
              </div>
              <div className="stack">
                <SkeletonSideCard rows={3} />
                <SkeletonSideCard rows={2} />
              </div>
            </div>
          </>
        ) : variant === 'detail' ? (
          <div className="grid-main">
            <div className="stack">
              <div className="card skeleton-card">
                <div className="card-head">
                  <Skeleton w={120} h={16} />
                  <Skeleton w={70} h={18} r={99} />
                </div>
                <Skeleton w="46%" h={22} />
                <Skeleton w="100%" h={10} r={99} />
                <div className="stat-grid">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} w="100%" h={54} r={10} />
                  ))}
                </div>
              </div>
              <div className="card skeleton-card">
                <div className="card-head">
                  <Skeleton w={110} h={16} />
                  <Skeleton w={92} h={32} r={9} />
                </div>
                <Skeleton w="100%" h={170} r={12} />
              </div>
            </div>
            <div className="stack">
              <SkeletonSideCard rows={4} />
              <SkeletonSideCard rows={3} />
            </div>
          </div>
        ) : (
          <div className="grid-main">
            <div className="stack">
              <SkeletonHabitCard />
              <SkeletonHabitCard />
              <SkeletonHabitCard />
            </div>
            <div className="stack">
              <SkeletonSideCard rows={3} />
            </div>
          </div>
        )}
      </div>
    </SkeletonRegion>
  )
}
