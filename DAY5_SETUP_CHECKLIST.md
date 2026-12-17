# Day 5 Setup Checklist

- [x] Supabase project selected: https://supabase.com/dashboard/project/vnnzohrwgnvmakxpyccq (project ref: `vnnzohrwgnvmakxpyccq`).
- [ ] Apply `supabase/migrations/0001_tokenwise_reports.sql`.
- [ ] Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to `.env`.
- [ ] Create a Resend API key and configure `RESEND_API_KEY`.
- [ ] Verify a sender domain and configure `RESEND_FROM_EMAIL`.
- [ ] Keep the Day 3 Upstash Redis URL/token configured for endpoint rate limits.
- [ ] Set `APP_BASE_URL` to `http://localhost:3000` locally.
- [ ] Run `npm install`, `npm run typecheck:api`, and `vercel dev`.
- [ ] Test save, share, OG image, email, and lead capture.
- [ ] Record the actual test outcomes in `BUILD_LOG_DAY5_DRAFT.md`.
- [ ] Conduct and document three real customer interviews in `CUSTOMER_CONVERSATIONS.md`.

Never commit `.env` or share the database secret key, Resend key, or Upstash token.
