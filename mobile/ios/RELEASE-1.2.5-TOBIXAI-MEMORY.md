# UniBix 1.2.5 (build 10) · TobixAI Memory

Apply this consolidated overlay to the official original Review/Support Android base.
Keep official Firebase config and exact project publishable key out of the archive, and perform the read-only release authentication preflight.

Open TobixAI → + → Memory. Use memory, Use campus profile, and Use relevant past chat topics default off. Master off stops adding memory to future requests without deleting notes. Manual notes can be edited, forgotten individually, or cleared. A "Remember that…" prompt opens a local review screen, not an automatic save. "What do you remember about me?" opens the local list. A student can also long-press their own message to draft a note. Each user account has a separate store in the private app SQLite DB; no custom cloud database, sync, or bulk mining of profile/other conversations.

When enabled, profile context uses FUOYE and the first name from the authenticated profile, not email, contact, or other account attributes. Past-chat context uses up to two topical labels from prior local TobixAI student turns and only when relevant to the current prompt; it is not a dump of transcripts. Up to three relevant user-approved preference notes can help in subsequent questions. Disclosures explain that relevant selected context goes to the AI provider on send. Common secrets and contact details are rejected as memory notes. The current prompt has priority over optional context (900-character existing contract), and enriched prompts are not stored back into chat history.

Device smoke: upgrade without uninstalling; verify default off, toggle and save a short CBT note, start a new chat and ask a CBT question, clear/disable memory and verify the same question is no longer personalized, sign into another test account and verify no notes or prior topics appear. Device and model response validation are separate from unit tests.
