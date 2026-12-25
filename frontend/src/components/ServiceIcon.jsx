export default function ServiceIcon({ name, className = 'w-8 h-8' }) {
  const stroke = 'currentColor'
  const common = { fill: 'none', stroke, strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }

  switch (name) {
    case 'lotus':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <path d="M24 40c-8 0-14-6-14-13 5 0 9 3 11 7 1-7 1-14 3-20 2 6 2 13 3 20 2-4 6-7 11-7 0 7-6 13-14 13Z" />
          <path d="M24 27c-3-5-3-12 0-19 3 7 3 14 0 19Z" />
        </svg>
      )
    case 'rings':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <circle cx="18" cy="28" r="8" />
          <circle cx="30" cy="28" r="8" />
          <path d="M20 14l4-6 4 6" />
        </svg>
      )
    case 'tray':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <ellipse cx="24" cy="30" rx="16" ry="4" />
          <path d="M16 30c0-7 4-13 8-13s8 6 8 13" />
          <path d="M24 17V9" />
        </svg>
      )
    case 'star':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <path d="M24 8l4.5 10 11 1.2-8.3 7.6 2.4 10.8L24 32l-9.6 5.6 2.4-10.8-8.3-7.6 11-1.2L24 8Z" />
        </svg>
      )
    case 'sound':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <path d="M9 18v12h6l10 8V10l-10 8H9Z" />
          <path d="M32 18a8 8 0 0 1 0 12" />
          <path d="M37 13a16 16 0 0 1 0 22" />
        </svg>
      )
    case 'theme':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <circle cx="24" cy="24" r="15" />
          <path d="M24 9v30M9 24h30" />
        </svg>
      )
    case 'destination':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <path d="M24 6c7 0 12 5.5 12 12.5C36 28 24 42 24 42S12 28 12 18.5C12 11.5 17 6 24 6Z" />
          <circle cx="24" cy="18" r="4" />
        </svg>
      )
    case 'corporate':
      return (
        <svg viewBox="0 0 48 48" className={className} {...common}>
          <rect x="9" y="18" width="14" height="22" />
          <rect x="25" y="9" width="14" height="31" />
          <path d="M13 24h6M13 30h6M29 16h6M29 22h6M29 28h6" />
        </svg>
      )
    default:
      return null
  }
}
