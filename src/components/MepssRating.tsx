'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Smile } from 'lucide-react'
import { cn } from '@/lib/utils'

// Dynamically import emoji picker to avoid SSR issues
const EmojiPicker = dynamic(() => import('emoji-picker-react'), {
  ssr: false,
  loading: () => <div className="p-4 text-center">Loading emojis...</div>
})

interface MepssRatingProps {
  dimension: string
  value: number
  note: string
  onChange: (value: number, note: string) => void
  icon?: React.ReactNode
  color?: string
  description?: string
}

export function MepssRating({
  dimension,
  value,
  note,
  onChange,
  icon,
  color = 'blue',
  description
}: MepssRatingProps) {
  const [hoveredValue, setHoveredValue] = useState<number | null>(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const emojiPickerRef = useRef<HTMLDivElement>(null)

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false)
      }
    }

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showEmojiPicker])

  const getRatingLabel = (rating: number) => {
    if (rating <= 2) return 'Very Poor'
    if (rating <= 4) return 'Poor'
    if (rating <= 6) return 'Fair'
    if (rating <= 8) return 'Good'
    return 'Excellent'
  }

  const getRatingColor = (rating: number) => {
    if (rating <= 2) return 'text-red-600'
    if (rating <= 4) return 'text-orange-600'
    if (rating <= 6) return 'text-yellow-600'
    if (rating <= 8) return 'text-blue-600'
    return 'text-green-600'
  }

  const displayValue = hoveredValue !== null ? hoveredValue : value

  return (
    <Card className="mb-6">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          {icon}
          {dimension}
        </CardTitle>
        {description && (
          <p className="text-sm text-gray-600">{description}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Rating Slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Rate from 1-10</Label>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-800">{displayValue}</span>
              <span className={cn("text-sm font-medium", getRatingColor(displayValue))}>
                {getRatingLabel(displayValue)}
              </span>
            </div>
          </div>
          
          {/* Custom Rating Buttons */}
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((rating) => (
              <button
                key={rating}
                type="button"
                className={cn(
                  "h-10 rounded-md text-sm font-medium transition-all",
                  "hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500",
                  value === rating
                    ? "bg-blue-500 text-white shadow-md"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
                onClick={() => onChange(rating, note)}
                onMouseEnter={() => setHoveredValue(rating)}
                onMouseLeave={() => setHoveredValue(null)}
              >
                {rating}
              </button>
            ))}
          </div>
          
          {/* Visual Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                displayValue <= 2 ? "bg-red-500" :
                displayValue <= 4 ? "bg-orange-500" :
                displayValue <= 6 ? "bg-yellow-500" :
                displayValue <= 8 ? "bg-blue-500" : "bg-green-500"
              )}
              style={{ width: `${(displayValue / 10) * 100}%` }}
            />
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor={`${dimension.toLowerCase()}-note`} className="text-sm font-medium">
              Add a note (optional)
            </Label>
            <div className="relative" ref={emojiPickerRef}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="h-8 w-8 p-0"
              >
                <Smile className="h-4 w-4" />
              </Button>
              {showEmojiPicker && (
                <div className="absolute right-0 top-10 z-50 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <EmojiPicker
                    onEmojiClick={(emojiData) => {
                      try {
                        onChange(value, note + emojiData.emoji)
                        setShowEmojiPicker(false)
                      } catch (error) {
                        console.error('Error adding emoji:', error)
                      }
                    }}
                    width={300}
                    height={400}
                  />
                </div>
              )}
            </div>
          </div>
          <Textarea
            id={`${dimension.toLowerCase()}-note`}
            placeholder={`Add more details about your ${dimension.toLowerCase()} state... 😊`}
            value={note}
            onChange={(e) => onChange(value, e.target.value)}
            className="min-h-[80px] resize-none"
          />
          <div className="text-xs text-gray-500 text-right">
            {note.length}/500
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
