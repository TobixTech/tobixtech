# Android status and study reminder update (1.2.6 build 11)
- Uses a simplified monochrome UniBix cap/U, an alpha-only notification icon in both Firebase and Expo manifest keys. No launcher icon change.
- Android keeps the existing best-effort alarm delivery, original channel ID and Expo record store. The new scoped native bridge schedules in one call, verifies readback, and clears its own partial state on exceptions. Permission fallback is only requested when the platform allows it. The list does not hold the confirmation UI open.
- Native build and measurement on a phone still required. Use the original production package signing certificate, exact approved Supabase publishable settings, and official Firebase client config. Test one push and one local reminder with the app in background. Confirm status-bar icon, set-time responsiveness, blocked notifications, existing reminder list and replacement without duplicates.
- Retains share-link changes; web rollout is separately gated.
