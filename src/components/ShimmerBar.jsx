export default function ShimmerBar({ active = true, className = '' }) {
  if (!active) return null
  return <span className={`shimmer-bar ${className}`.trim()} aria-hidden="true" />
}
