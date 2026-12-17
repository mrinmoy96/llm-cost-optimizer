-- TokenWise Day 5: PostgreSQL persistence, report shares, leads and email audit.
-- Apply in the Supabase SQL Editor or through the Supabase CLI.

create extension if not exists pgcrypto;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  report_name text not null check (char_length(report_name) between 1 and 120),
  baseline_monthly_spend numeric(24, 4) not null check (baseline_monthly_spend >= 0),
  optimized_monthly_spend numeric(24, 4) not null check (optimized_monthly_spend >= 0),
  monthly_savings numeric(24, 4) not null,
  yearly_savings numeric(24, 4) not null,
  cost_summary jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workloads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  workload_key text not null,
  position integer not null default 0,
  title text not null,
  current_model_id text not null,
  current_model_name text not null,
  recommended_model_name text not null,
  monthly_requests bigint not null check (monthly_requests >= 0),
  average_input_tokens integer not null check (average_input_tokens >= 0),
  average_output_tokens integer not null check (average_output_tokens >= 0),
  task_type text not null check (task_type in ('chat','classification-extraction','summarization','code-generation','rag-qa','agentic-multistep')),
  quality_requirement text not null check (quality_requirement in ('must-stay-frontier','good-enough','cheapest-that-works')),
  repeated_prefix_percent numeric(5,2) not null check (repeated_prefix_percent between 0 and 100),
  non_urgent_percent numeric(5,2) not null check (non_urgent_percent between 0 and 100),
  baseline_monthly_cost numeric(24,4) not null,
  optimized_monthly_cost numeric(24,4) not null,
  monthly_savings numeric(24,4) not null,
  cost_result jsonb not null,
  created_at timestamptz not null default now(),
  unique(report_id, workload_key)
);

create table if not exists public.report_shares (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  token_hash char(64) not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  name text not null check (char_length(name) between 2 and 100),
  email text not null,
  company_name text not null,
  message text not null default '',
  monthly_savings numeric(24,4) not null,
  consent boolean not null check (consent = true),
  source text not null default 'tokenwise-results-cta',
  created_at timestamptz not null default now()
);

create table if not exists public.email_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  recipient_email text not null,
  provider_message_id text,
  status text not null check (status in ('accepted','failed')),
  created_at timestamptz not null default now()
);

create index if not exists workloads_report_id_position_idx on public.workloads(report_id, position);
create index if not exists report_shares_report_id_idx on public.report_shares(report_id);
create index if not exists leads_created_at_idx on public.leads(created_at desc);
create index if not exists email_delivery_logs_report_id_idx on public.email_delivery_logs(report_id);

-- All application access goes through server-side API functions. No anonymous browser
-- role can read reports, lead PII, email recipients, or share-token hashes.
alter table public.reports enable row level security;
alter table public.workloads enable row level security;
alter table public.report_shares enable row level security;
alter table public.leads enable row level security;
alter table public.email_delivery_logs enable row level security;

revoke all on public.reports, public.workloads, public.report_shares, public.leads, public.email_delivery_logs from anon, authenticated;
grant all on public.reports, public.workloads, public.report_shares, public.leads, public.email_delivery_logs to service_role;
