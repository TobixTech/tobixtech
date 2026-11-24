# Fix localhost magic link and enable TobixFuoye OTP emails

## Symptom
The email subject is **Your Magic Link**, sender is **Supabase Auth**, and clicking Log In reaches `http://localhost:3000/?code=...` with ERR_CONNECTION_REFUSED.

## Root cause
Supabase's Magic Link/OTP email template contains `{{ .ConfirmationURL }}` rather than `{{ .Token }}`. A magic link redirects using the project's Auth Site URL or allowed redirect URL. An inactive localhost port refuses connections. Email OTP and magic-link confirmation are alternative passwordless formats.

## Required hosted Supabase Dashboard settings (manual)
Project: TobixFuoye-connected Supabase project.
1. **Authentication > URL Configuration > Site URL**: set `https://tobixfuoye.com.ng` (not localhost).
2. **Redirect URLs allow list**: include `https://tobixfuoye.com.ng/auth/callback` and `https://tobixfuoye.com.ng/**`. Add a specific preview callback only for permitted previews; do not wildcard arbitrary hosts.
3. **Authentication > Email Templates > Magic Link**: change subject to `🔐 Your TobixFuoye sign-in code`. Replace HTML body with the contents of `supabase/email-templates/student-email-otp.html`. Verify template has **`{{ .Token }}`**, not `{{ .ConfirmationURL }}`.
4. For first-time users also inspect the **Confirm signup** template and account confirmation settings. If a separate first-time template is sent, provide a matching secure OTP template and test signup and returning-user flows. Do not disable email confirmations for convenience.
5. **Authentication > Providers > Email**: verify Email provider is enabled, rate limits and Confirm email are appropriate.
6. For production deliverability, configure a verified custom SMTP sender. Default Supabase SMTP is not intended for high-volume production. A custom sender can be branded (e.g. `TobixFuoye <noreply@...>` only if that domain/address is verified). Free Supabase plans may include Supabase attribution.
7. After saving, test on a controlled new account: receive 6-digit code, verify it in the **same browser modal**, complete new profile, sign out, sign in, recover existing profile. Test resend throttling and expired/incorrect codes.
8. If a user receives an old magic-link email, discard it and request a fresh code after the template has been updated. Don't publish or share the login URL since it may contain a one-time auth code.

## Code-side safety
The modal in `components/email-gate-modal.tsx` sends via `signInWithOtp` and verifies `verifyOtp({ email, token, type: 'email' })`. It supplies the canonical production callback URL for magic-link fallback. The template must be installed separately through Supabase Auth settings; committing HTML alone does not change messages sent by Supabase.

## Tests
- New user gets code, not clickable localhost link.
- Existing user gets code and original profile/CBT history is restored.
- Browser with wrong email cannot access someone else's profile.
- OTP expires and failed attempts are rate limited.
- Unsubscribe works for marketing emails but not necessary security verification messages.
- Admin login still works independently.

No SQL migration can safely replace hosted Auth template configuration. This step is done in the Supabase dashboard by an authorized operator.
