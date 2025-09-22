'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { EnhancedSlider } from '@/components/ui/enhanced-slider'
import { EmojiSelector } from '@/components/ui/emoji-selector'
import { cn } from '@/lib/utils'

interface MepssRatingProps {
  dimension: string
  value: number
  note: string
  onChange: (value: number, note: string, emojis?: string[]) => void
  icon?: React.ReactNode
  color?: string
  description?: string
  selectedEmojis?: string[]
}

export function MepssRating({
  dimension,
  value,
  note,
  onChange,
  icon,
  color = 'blue',
  description,
  selectedEmojis = []
}: MepssRatingProps) {
  const [hoveredValue, setHoveredValue] = useState<number | null>(null)
  const [emojis, setEmojis] = useState<string[]>(selectedEmojis)

  // Update emojis when selectedEmojis prop changes
  useEffect(() => {
    setEmojis(selectedEmojis)
  }, [selectedEmojis])

  const handleEmojiAdd = (emoji: string) => {
    const newEmojis = [...emojis, emoji]
    setEmojis(newEmojis)
    onChange(value, note, newEmojis)
  }

  const handleEmojiRemove = (emoji: string) => {
    const newEmojis = emojis.filter(e => e !== emoji)
    setEmojis(newEmojis)
    onChange(value, note, newEmojis)
  }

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
          
          {/* Enhanced Slider */}
          <EnhancedSlider
            value={value}
            onChange={(newValue) => onChange(newValue, note, emojis)}
            min={1}
            max={10}
            color={
              displayValue <= 2 ? "red" :
              displayValue <= 4 ? "orange" :
              displayValue <= 6 ? "blue" :
              displayValue <= 8 ? "blue" : "green"
            }
            className="px-2"
          />
        </div>

        {/* Emoji Selection */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Express with emojis (optional)</Label>
          <EmojiSelector
            selectedEmojis={emojis}
            onEmojiAdd={handleEmojiAdd}
            onEmojiRemove={handleEmojiRemove}
            maxEmojis={3}
          />
        </div>

        {/* Optional Note */}
        <div className="space-y-2">
          <Label htmlFor={`${dimension.toLowerCase()}-note`} className="text-sm font-medium">
            Add a note (optional)
          </Label>
          <Textarea
            id={`${dimension.toLowerCase()}-note`}
            placeholder={`Add more details about your ${dimension.toLowerCase()} state...`}
            value={note}
            onChange={(e) => onChange(value, e.target.value, emojis)}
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
