# UniBix release readiness

Use the authorized candidate version before routing traffic. `GET /api/admin/unibix/payment-connection` requires a confirmed administrator and performs only an authenticated, status-only Kora GET; it never initializes, reconciles, reads, or pays a booking. No provider response body is read or returned. `GET /api/admin/unibix/push?action=connection` verifies Firebase authorization without sending. For TobixAI, ask for a short synthetic response and verify that the stream contains text rather than an error. The legacy web chat and the UniBix native API use the supported Groq GPT-OSS models. Do not send a student alert or create a payment as part of these checks.

The upload must preserve the currently live shared-booking intake and issuance settings. Verify the shared-booking page and the admin-only, read-only payment connection without creating a booking, issuing payment slots, or sending alerts.
