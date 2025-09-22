'use client'

import React, { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface EnhancedSliderProps {
  value: number | null
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
  showValue?: boolean
  color?: string
}

export function EnhancedSlider({
  value,
  onChange,
  min = 1,
  max = 10,
  step = 1,
  className = '',
  showValue = true,
  color = 'blue'
}: EnhancedSliderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const sliderRef = useRef<HTMLDivElement>(null)
  const currentValue = value ?? Math.floor((min + max) / 2)

  const getColorClasses = (colorName: string) => {
    const colors = {
      blue: {
        track: 'bg-blue-500',
        handle: 'bg-blue-500 border-blue-600',
        text: 'text-white'
      },
      green: {
        track: 'bg-green-500',
        handle: 'bg-green-500 border-green-600',
        text: 'text-white'
      },
      purple: {
        track: 'bg-purple-500',
        handle: 'bg-purple-500 border-purple-600',
        text: 'text-white'
      },
      red: {
        track: 'bg-red-500',
        handle: 'bg-red-500 border-red-600',
        text: 'text-white'
      },
      orange: {
        track: 'bg-orange-500',
        handle: 'bg-orange-500 border-orange-600',
        text: 'text-white'
      }
    }
    return colors[colorName as keyof typeof colors] || colors.blue
  }

  const colorClasses = getColorClasses(color)
  const percentage = ((currentValue - min) / (max - min)) * 100

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    updateValue(e)
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      updateValue(e)
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const updateValue = (e: MouseEvent | React.MouseEvent) => {
    if (!sliderRef.current) return

    const rect = sliderRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
    const newValue = Math.round(min + (percentage / 100) * (max - min))
    
    if (newValue !== currentValue) {
      onChange(newValue)
    }
  }

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging])

  return (
    <div className={cn('relative w-full py-4', className)}>
      {/* Track */}
      <div
        ref={sliderRef}
        className="relative h-2 bg-gray-200 rounded-full cursor-pointer"
        onMouseDown={handleMouseDown}
      >
        {/* Filled track */}
        <div
          className={cn('absolute h-full rounded-full transition-all duration-200', colorClasses.track)}
          style={{ width: `${percentage}%` }}
        />
        
        {/* Handle */}
        <div
          className={cn(
            'absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 cursor-pointer transition-all duration-200 flex items-center justify-center text-xs font-bold shadow-lg',
            colorClasses.handle,
            colorClasses.text,
            isDragging ? 'scale-110 shadow-xl' : 'hover:scale-105'
          )}
          style={{ left: `calc(${percentage}% - 16px)` }}
        >
          {showValue && currentValue}
        </div>
      </div>
      
      {/* Value labels */}
      <div className="flex justify-between text-xs text-gray-500 mt-2">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}
