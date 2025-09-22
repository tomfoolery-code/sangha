'use client'

import React, { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { Smile, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// Dynamically import emoji picker to avoid SSR issues
const EmojiPicker = dynamic(() => import('emoji-picker-react'), {
  ssr: false,
  loading: () => <div className="p-4 text-center">Loading emojis...</div>
})

interface EmojiSelectorProps {
  selectedEmojis: string[]
  onEmojiAdd: (emoji: string) => void
  onEmojiRemove: (emoji: string) => void
  maxEmojis?: number
  className?: string
}

export function EmojiSelector({
  selectedEmojis,
  onEmojiAdd,
  onEmojiRemove,
  maxEmojis = 5,
  className = ''
}: EmojiSelectorProps) {
  const [showPicker, setShowPicker] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowPicker(false)
      }
    }

    if (showPicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showPicker])

  const handleEmojiClick = (emojiData: any) => {
    const emoji = emojiData.emoji
    if (!selectedEmojis.includes(emoji) && selectedEmojis.length < maxEmojis) {
      onEmojiAdd(emoji)
    }
    setShowPicker(false)
  }

  const handleEmojiRemove = (emoji: string) => {
    onEmojiRemove(emoji)
  }

  return (
    <div className={cn('space-y-2', className)}>
      {/* Selected Emojis Display */}
      {selectedEmojis.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedEmojis.map((emoji, index) => (
            <div
              key={`${emoji}-${index}`}
              className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 border border-blue-200 rounded-full text-sm hover:bg-blue-100 transition-colors"
            >
              <span className="text-lg">{emoji}</span>
              <button
                type="button"
                onClick={() => handleEmojiRemove(emoji)}
                className="text-blue-600 hover:text-blue-800 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Emoji Picker Button and Picker */}
      <div className="relative" ref={pickerRef}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowPicker(!showPicker)}
          className="h-8 w-8 p-0"
          disabled={selectedEmojis.length >= maxEmojis}
        >
          <Smile className="h-4 w-4" />
        </Button>
        
        {showPicker && (
          <div className="absolute right-0 top-10 z-50 bg-white border border-gray-200 rounded-lg shadow-lg">
            <EmojiPicker
              onEmojiClick={handleEmojiClick}
              width={300}
              height={400}
            />
          </div>
        )}
      </div>

      {/* Helper text */}
      {selectedEmojis.length >= maxEmojis && (
        <p className="text-xs text-gray-500">
          Maximum {maxEmojis} emojis selected
        </p>
      )}
    </div>
  )
}
