"use client"

import { useEffect, useState } from "react"

export default function OfflineBanner() {
  const [online, setOnline] = useState(true)
  const [showBack, setShowBack] = useState(false)

  useEffect(() => {
    if (typeof navigator === "undefined") return
    setOnline(navigator.onLine)
    const onOnline = () => {
      setOnline(true)
      setShowBack(true)
      setTimeout(() => setShowBack(false), 2000)
    }
    const onOffline = () => {
      setOnline(false)
      setShowBack(false)
    }
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    return () => {
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
    }
  }, [])

  if (online && !showBack) return null
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: online ? "#2A231D" : "#8A7D70",
        color: "#FFF7EC",
        textAlign: "center",
        padding: "6px 12px",
        fontSize: 13,
        boxShadow: "none",
      }}
    >
      {online ? "Back online" : "You're offline"}
    </div>
  )
}