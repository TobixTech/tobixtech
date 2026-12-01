-- Keep private chat and booking writes behind the app's server routes.
-- Keep the existing booking profile editor and admin verification compatible
-- until their updates are moved to scoped server routes.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.chat_histories FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.agreement_codes FROM PUBLIC, anon, authenticated;
GRANT UPDATE (occupant_name, occupant_whatsapp, occupant_email, is_verified)
ON TABLE public.agreement_codes TO authenticated;

-- Existing triggers execute these functions without a client EXECUTE grant.
REVOKE EXECUTE ON FUNCTION public.bump_talk_post_comment_count() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bump_talk_post_like_count() FROM PUBLIC, anon, authenticated;
