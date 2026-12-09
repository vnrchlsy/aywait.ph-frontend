'use client'

import { useState } from 'react'
import { publicEnv } from '@/lib/env'
import { Button } from '@/components/ui'

export default function TellAFriend() {
  const [copied, setCopied] = useState(false)

  async function onClick() {
    setCopied(false)
    const url = publicEnv().siteUrl
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'AyWait PH', text: 'Check a plate before you ride.', url })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // Nothing more to try; stay quiet rather than show a misleading status.
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="ghost" onClick={onClick} className="w-full">
        Tell a friend about AyWait
      </Button>
      <p role="status" className="text-center text-sm text-muted">
        {copied ? 'Link copied' : ''}
      </p>
    </div>
  )
}
