import { NextRequest } from 'next/server'

interface RateLimitConfig {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Maximum requests per window
}

interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

// In-memory store for MVP (consider Redis for production)
const store: RateLimitStore = {}

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  Object.keys(store).forEach(key => {
    if (store[key].resetTime < now) {
      delete store[key]
    }
  })
}, 5 * 60 * 1000)

export function createRateLimit(config: RateLimitConfig) {
  return function rateLimit(request: NextRequest, identifier?: string): {
    success: boolean
    limit: number
    remaining: number
    resetTime: number
  } {
    const key = identifier || getClientIdentifier(request)
    const now = Date.now()
    const windowStart = now - config.windowMs

    // Get or create rate limit entry
    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 0,
        resetTime: now + config.windowMs
      }
    }

    const entry = store[key]

    // Check if within rate limit
    if (entry.count >= config.maxRequests) {
      return {
        success: false,
        limit: config.maxRequests,
        remaining: 0,
        resetTime: entry.resetTime
      }
    }

    // Increment counter
    entry.count++

    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - entry.count,
      resetTime: entry.resetTime
    }
  }
}

function getClientIdentifier(request: NextRequest): string {
  // Try to get user ID from auth header first
  const authHeader = request.headers.get('authorization')
  if (authHeader) {
    // This is a simplified approach - in production you'd decode the JWT
    return `auth:${authHeader.slice(0, 20)}`
  }

  // Fall back to IP address
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : request.ip || 'unknown'
  return `ip:${ip}`
}

// Predefined rate limiters for different endpoints
export const rateLimiters = {
  // General API rate limit
  general: createRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100 // 100 requests per 15 minutes
  }),

  // Auth endpoints (more restrictive)
  auth: createRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10 // 10 requests per 15 minutes
  }),

  // Check-in creation (prevent spam)
  checkinCreate: createRateLimit({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 25 // 25 requests per minute
  }),

  // Draft saving (more lenient for auto-save)
  draftSave: createRateLimit({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 20 // 20 requests per minute
  })
}
