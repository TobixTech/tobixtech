# CBT requests and student PDF contributions

Disabled unless the server-only environment variable `LEARNING_CONTRIBUTIONS_ENABLED=true` is set. For QA, use an isolated Supabase project or database branch and its corresponding preview credentials; apply the migration there first. Do not use production URLs in the preview.

- Signed-out form submission must return 401. Ordinary signed-in students can submit requests, text, or a PDF only while the flag is enabled, but cannot list/download/review entries.
- On mobile test a course or department request, a pasted past-question submission, and a permitted past PDF. Try a missing rights checkbox, renamed non-PDF, an oversized file, and the sixth submission within 24 hours. Confirm the standard review inbox still works.
- Open Admin → Review & Support → CBT requests & contributions. Verify the three statuses, forced attachment response, and denial to signed-out/ordinary users or public storage paths. Confirm a rejected record cannot be downloaded and reviewing is not publication.
- PDFs are user-supplied untrusted files; file signature checks are not malware scanning. Do not open untrusted PDFs outside a safe review environment. Before broad rollout, establish a retention/cleanup process for rejected and abandoned uploads and consider malware scanning.

Native local Auth, PostgREST and Storage testing validated submission, admin attachment download, and anonymous / student denial. No real student data was used in the fixture.
