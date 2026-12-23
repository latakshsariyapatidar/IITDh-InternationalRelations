import { useEffect, useState } from 'react'
import apiClient from '../../api/client'
import { resolveMediaUrl } from '../../utils/media'

// Photos for the office directory are managed in the admin "Contacts" screen.
// People are matched by NAME (titles and middle names ignored), because emails
// in the admin data can be shared or mistyped and would show the wrong face.
// A contact with no name (e.g. the Inbound/Outbound desks) falls back to email.
// One request is shared by every avatar on the page.
let photoMapPromise = null

const normEmail = (v) => (v || '').trim().toLowerCase()
const nameTokens = (v) =>
  (v || '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((t) => t && !['prof', 'dr', 'mr', 'ms', 'mrs'].includes(t))

// Every word of the shorter name appears in the longer one.
function sameName(a, b) {
  const ta = nameTokens(a)
  const tb = nameTokens(b)
  if (ta.length === 0 || tb.length === 0) return false
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta]
  return short.every((t) => long.includes(t))
}

function loadContactPhotos() {
  if (!photoMapPromise) {
    photoMapPromise = apiClient
      .get('/contacts', { params: { isActive: true } })
      .then((res) => {
        const data = res.data?.data
        return Array.isArray(data) ? data : data?.contacts || []
      })
      .catch((err) => {
        console.error('Failed to load contact photos', err)
        photoMapPromise = null
        return []
      })
  }
  return photoMapPromise
}

function pickPhoto(rows, email, name) {
  if (name) {
    const named = rows.filter((r) => r.name && sameName(r.name, name))
    if (named.length > 0) {
      const best = named.find((r) => r.photoUrl && normEmail(r.email) === normEmail(email))
        || named.find((r) => r.photoUrl)
      return best?.photoUrl || null
    }
  }
  const nameless = rows.find((r) => !r.name && r.photoUrl && normEmail(r.email) === normEmail(email))
  return nameless?.photoUrl || null
}

export function useContactPhoto(email, name) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    if (!email) return undefined
    loadContactPhotos().then((rows) => {
      if (alive) setUrl(pickPhoto(rows, email, name))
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
