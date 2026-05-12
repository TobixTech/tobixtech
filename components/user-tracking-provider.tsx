"use client"

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react"
import { EmailCollectionModal } from "./email-collection-modal"
import { getOrCreateProfile, trackInterest, shouldShowEmailModal } from "@/lib/user-profile"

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
  triggerEmailModal: (variant?: "default" | "accommodation" | "admission" | "ai", accomName?: string) => void
}

const UserTrackingContext = createContext<UserTrackingContextType | null>(null)

export function useUserTracking() {
  const ctx = useContext(UserTrackingContext)
  if (!ctx) throw new Error("useUserTracking must be used within UserTrackingProvider")
  return ctx
}

export function UserTrackingProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [modalVariant, setModalVariant] = useState<"default" | "accommodation" | "admission" | "ai">("default")
  const [modalAccomName, setModalAccomName] = useState<string>()

  // Initialize profile on mount
  useEffect(() => {
    const init = async () => {
      try {
        const p = await getOrCreateProfile()
        setProfile(p)

        // Check if we should show engagement-based modal
        // Wait a bit before showing to not be too aggressive
        if (shouldShowEmailModal(p)) {
          const lastShown = localStorage.getItem("tbx_email_modal_shown")
          if (!lastShown || Date.now() - Number(lastShown) > 24 * 60 * 60 * 1000) {
            setTimeout(() => {
              setModalVariant("default")
              setShowModal(true)
              localStorage.setItem("tbx_email_modal_shown", String(Date.now()))
            }, 5000) // 5 second delay
          }
        }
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

  const triggerEmailModal = useCallback((
    variant: "default" | "accommodation" | "admission" | "ai" = "default",
    accomName?: string
  ) => {
    // Don't show if already have email
    if (profile?.email) return
    
    setModalVariant(variant)
    setModalAccomName(accomName)
    setShowModal(true)
  }, [profile?.email])

  const handleModalClose = () => {
    setShowModal(false)
    setModalAccomName(undefined)
  }

  const handleEmailSuccess = (email: string) => {
    setProfile((p) => (p ? { ...p, email } : null))
  }

  return (
    <UserTrackingContext.Provider
      value={{
        profile,
        hasEmail: !!profile?.email,
        trackAccommodationView,
        trackDepartmentView,
        trackSearch,
        triggerEmailModal,
      }}
    >
      {children}
      {showModal && (
        <EmailCollectionModal
          variant={modalVariant}
          accommodationName={modalAccomName}
          forceShow
          onClose={handleModalClose}
          onSuccess={handleEmailSuccess}
        />
      )}
    </UserTrackingContext.Provider>
  )
}
