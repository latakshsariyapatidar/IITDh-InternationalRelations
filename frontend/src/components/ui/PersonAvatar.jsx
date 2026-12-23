import { useEffect, useState } from 'react'
import apiClient from '../../api/client'
import { resolveMediaUrl } from '../../utils/media'

// Photos for the office directory are managed in the admin "Contacts" screen
// and matched to the people listed on the site by e-mail address. One request
// is shared by every avatar on the page.
let photoMapPromise = null

function loadContactPhotos() {
  if (!photoMapPromise) {
    photoMapPromise = apiClient
      .get('/contacts', { params: { isActive: true } })
      .then((res) => {
        const data = res.data?.data
        const rows = Array.isArray(data) ? data : data?.contacts || []
        const map = {}
        for (const row of rows) {
          if (row.email && row.photoUrl) map[row.email.trim().toLowerCase()] = row.photoUrl
        }
        return map
      })
      .catch((err) => {
        console.error('Failed to load contact photos', err)
        photoMapPromise = null
        return {}
      })
  }
  return photoMapPromise
}

export function useContactPhoto(email) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    if (!email) return undefined
    loadContactPhotos().then((map) => {
      if (alive) setUrl(map[email.trim().toLowerCase()] || null)
    })
    return () => { alive = false }
  }, [email])
  return url
}

/** Arched portrait; falls back to the person's initial when there is no photo. */
export default function PersonAvatar({ name, email, photoUrl, className = 'h-24 w-20', textClassName = 'text-3xl' }) {
  const fetched = useContactPhoto(photoUrl ? null : email)
  const [failed, setFailed] = useState(false)
  const src = !failed && (photoUrl || fetched)
  const initial = (name || '?').replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').charAt(0)

  return (
    <div
      aria-hidden={src ? undefined : 'true'}
      className={`flex shrink-0 items-end justify-center overflow-hidden rounded-t-full bg-plum-tint font-heading! text-plum ${className} ${src ? '' : `pb-3 ${textClassName}`}`}
    >
      {src ? (
        <img
          src={resolveMediaUrl(src)}
          alt={name || ''}
          className="h-full w-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        initial
      )}
    </div>
  )
}
