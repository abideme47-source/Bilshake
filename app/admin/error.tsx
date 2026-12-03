"use client"

import { useEffect } from "react"

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="admin-error">
      <h1>Something went wrong</h1>
      <pre>{error.message || "Unknown error"}</pre>
      <button type="button" className="button primary" onClick={reset}>Reload</button>
    </div>
  )
}