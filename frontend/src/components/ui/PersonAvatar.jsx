import { useEffect, useState } from 'react'
import apiClient from '../../api/client'
import { resolveMediaUrl } from '../../utils/media'

// Photos for the office directory are managed in the admin "Contacts" screen
// and matched to the people listed on the site by e-mail address. Several
// contacts can share one mailbox (e.g. the office inbox), so an e-mail alone is
// not enough: when it is shared, the person's name must also match, otherwise
// we show the initial rather than somebody else's face. One request is shared
// by every avatar on the page.
let photoMapPromise = null

const normEmail = (v) => (v || '').trim().toLowerCase()
const normName = (v) =>
  (v || '')
    .toLowerCase()
    .replace(/\b(prof|dr|mr|ms|mrs)\b\.?/g, '')
    .replace(/[^a-z]/g, '')

function loadContactPhotos() {
  if (!photoMapPromise) {
    photoMapPromise = apiClient
      .get('/contacts', { params: { isActive: true } })
      .then((res) => {
        const data = res.data?.data
        const rows = Array.isArray(data) ? data : data?.contacts || []
        const map = {}
        for (const row of rows) {
          const key = normEmail(row.email)
          if (key) (map[key] ||= []).push(row)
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

function pickPhoto(map, email, name) {
  const rows = map[normEmail(email)] || []
  if (rows.length === 0) return null
  const wanted = normName(name)
  const byName = wanted && rows.find((r) => normName(r.name) === wanted || normName(r.title) === wanted)
  if (byName) return byName.photoUrl || null
  // Unambiguous mailbox: the only contact using it is this person.
  if (rows.length === 1) return rows[0].photoUrl || null
  return null
}

export function useContactPhoto(email, name) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    if (!email) return undefined
    loadContactPhotos().then((map) => {
      if (alive) setUrl(pickPhoto(map, email, name))
    })
    return () => { alive = false }
  }, [email, name])
  return url
}

/** Arched portrait; falls back to the person's initial when there is no photo. */
export default function PersonAvatar({ name, email, photoUrl, className = 'h-24 w-20', textClassName = 'text-3xl' }) {
  const fetched = useContactPhoto(photoUrl ? null : email, name)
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
