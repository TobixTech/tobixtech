"use client"

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react"
import { ensureProfile, trackInterest, needsEmailCollection, hasStoredEmail } from "@/lib/user-profile"

type Profile = {
  id: string
  email: string | null
  name: string | null
  page_views: number
  ai_conversations: number
  engagement_score: number
}

type UserTrackingContextType = {
  profile: Profile | null
  hasEmail: boolean
  trackAccommodationView: (id: string) => void
  trackDepartmentView: (name: string) => void
  trackSearch: (query: string) => void
}

const UserTrackingContext = createContext<UserTrackingContextType | null>(null)

export function useUserTracking() {
  const ctx = useContext(UserTrackingContext)
  if (!ctx) throw new Error("useUserTracking must be used within UserTrackingProvider")
  return ctx
}

export function UserTrackingProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)

  // Initialize profile on mount - creates ONE stable ID per device
  useEffect(() => {
    const init = async () => {
      try {
        const p = await ensureProfile()
        setProfile(p)
      } catch {
        // Silent fail - tracking is non-critical
      }
    }
    init()
  }, [])

  const trackAccommodationView = useCallback((id: string) => {
    trackInterest("accommodation", id)
  }, [])

  const trackDepartmentView = useCallback((name: string) => {
    trackInterest("department", name)
  }, [])

  const trackSearch = useCallback((query: string) => {
    trackInterest("search", query)
  }, [])

  return (
    <UserTrackingContext.Provider
      value={{
        profile,
        hasEmail: hasStoredEmail(),
        trackAccommodationView,
        trackDepartmentView,
        trackSearch,
      }}
    >
      {children}
    </UserTrackingContext.Provider>
  )
}
