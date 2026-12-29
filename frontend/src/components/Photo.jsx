import { useState } from 'react'
import { photoSrcSet } from '../lib/api.js'

/** A photo below the first screen: loaded only when needed, at a size that fits the visitor's display.
 *  A photo that can't be loaded is left out instead of showing the browser's broken-image box. */
export default function Photo({ src, alt = '', sizes, className = '', onError }) {
  const [failedSrc, setFailedSrc] = useState('')
  if (failedSrc === src) return null
  return (
    <img
      // loading, sizes and srcSet before src: React sets them in this order, and the
      // browser starts downloading as soon as src is set.
      loading="lazy"
      decoding="async"
      sizes={sizes}
      srcSet={photoSrcSet(src, [480, 800, 1200])}
      src={src}
      alt={alt}
      onError={() => {
        setFailedSrc(src)
        onError?.()
      }}
      className={`object-cover ${className}`}
    />
  )
}
