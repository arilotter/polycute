/**
 * Permission Gate Module
 *
 * CRITICAL: This module is deliberately isolated with pure functions and no external dependencies.
 * It defines the privacy boundary for the application.
 * In v2 (multi-user hosted), this exact file moves to server middleware with minimal changes.
 *
 * The grep rule: if you find perspective filtering logic anywhere else, that's a privacy bug.
 * All perspective scoping MUST go through scopeClaims().
 */

import type { Claim, PermissionScope } from '../types'

/**
 * Filter claims by permission scope.
 * This is the core privacy function.
 */
export function scopeClaims(claims: Claim[], scope: PermissionScope): Claim[] {
  switch (scope.mode) {
    case 'omniscient':
      return claims

    case 'single': {
      const perspectiveId = scope.perspectiveIds?.[0]
      if (!perspectiveId) return []
      return claims.filter((claim) => claim.perspectiveId === perspectiveId)
    }

    case 'multi': {
      if (!scope.perspectiveIds || scope.perspectiveIds.length === 0) {
        return []
      }
      const allowedIds = new Set(scope.perspectiveIds)
      return claims.filter((claim) => allowedIds.has(claim.perspectiveId))
    }

    default:
      // Exhaustiveness check - TypeScript will error if we add a new mode
      const _exhaustive: never = scope.mode
      return _exhaustive
  }
}

/**
 * Check if a single claim is visible in the given scope.
 */
export function canViewClaim(claim: Claim, scope: PermissionScope): boolean {
  switch (scope.mode) {
    case 'omniscient':
      return true

    case 'single': {
      const perspectiveId = scope.perspectiveIds?.[0]
      return perspectiveId ? claim.perspectiveId === perspectiveId : false
    }

    case 'multi': {
      if (!scope.perspectiveIds || scope.perspectiveIds.length === 0) {
        return false
      }
      return scope.perspectiveIds.includes(claim.perspectiveId)
    }

    default:
      const _exhaustive: never = scope.mode
      return _exhaustive
  }
}

/**
 * Check if synthesis queries are allowed for this scope.
 * v1: always true (client-side, no auth)
 * v2: check auth token
 */
export function canRunSynthesis(_scope: PermissionScope): boolean {
  // v1: no restrictions
  return true
}

/**
 * Validate and potentially downgrade a requested scope based on user permissions.
 * v1: pass-through (no auth)
 * v2: enforce what scopes a user can request
 */
export function validateScope(
  requestedScope: PermissionScope,
  _userId?: string
): PermissionScope {
  // v1: no validation, return as-is
  return requestedScope
}
