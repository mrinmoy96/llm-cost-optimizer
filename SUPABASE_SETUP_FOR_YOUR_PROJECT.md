# Supabase setup for this TokenWise project

Supabase project dashboard: https://supabase.com/dashboard/project/vnnzohrwgnvmakxpyccq

Project reference: `vnnzohrwgnvmakxpyccq`

The server API URL is prefilled in `.env.example` as `https://vnnzohrwgnvmakxpyccq.supabase.co`. This does **not** mean the database schema has been applied yet. You must run the migration in your Supabase account.

## Apply the database schema

1. Open the dashboard link above and sign in.
2. Open **SQL Editor** and create a new query.
3. Open `supabase/migrations/0001_tokenwise_reports.sql` from this project.
4. Copy the full SQL contents into the SQL Editor and run it.
5. Open **Table Editor** and confirm these tables exist: `reports`, `workloads`, `report_shares`, `leads`, and `email_delivery_logs`.

## Add the server-only key locally

1. In the Supabase dashboard, open **Project Settings → API Keys** (the exact menu label may vary).
2. Copy the server-side **Secret key**. The legacy `service_role` key is also accepted by this project.
3. Copy `.env.example` to `.env` and set `SUPABASE_SECRET_KEY` to that value. Keep it server-side: do not add a `VITE_` prefix, commit `.env`, paste the key into chat, or place it in frontend code.

The dashboard URL alone does not grant external access to this account. The migration is included in this ZIP, but it is not run against your hosted database until you execute it while signed in.
