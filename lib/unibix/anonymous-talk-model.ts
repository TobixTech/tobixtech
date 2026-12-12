export const anonymousTalkReasons = {
  harassment: "Harassment or bullying",
  "personal-info": "Personal information",
  spam: "Spam or promotion",
  other: "Something else",
} as const

export type AnonymousTalkReason = keyof typeof anonymousTalkReasons
export type AnonymousTalkState = "pending" | "approved" | "rejected" | "removed"
export type AnonymousTalkPost = {
  id: string
  parentId: string | null
  body: string
  createdAt: string
}
export type AnonymousTalkEntry = AnonymousTalkPost & { state: AnonymousTalkState; withdrawn?: boolean }
export type AnonymousModerationEntry = AnonymousTalkEntry & { reasons: AnonymousTalkReason[] }

export const anonymousTalkRules =
  "Be kind. Don’t identify yourself or someone else, name people in accusations, or include contact details or links. Staff review every post before it appears."
export const anonymousTalkPrivacy =
  "Your name is hidden from other students. Your signed-in account is recorded privately for abuse prevention."
