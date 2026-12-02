create table if not exists public.demo_ride_requests (
  id text primary key default gen_random_uuid()::text,
  passenger_id text not null,
  passenger_pseudo text not null,
  service_type text not null check (service_type in ('car', 'moto')),
  pickup_address text not null,
  via_address text,
  destination_address text not null,
  proposed_price integer not null check (proposed_price > 0),
  final_price integer,
  payment_method text not null check (payment_method in ('cash', 'mobile_money')),
  passenger_count integer not null default 1 check (passenger_count between 1 and 8),
  luggage_count integer not null default 0 check (luggage_count between 0 and 20),
  distance_km numeric,
  estimated_duration_minutes integer,
  pickup_latitude numeric,
  pickup_longitude numeric,
  via_latitude numeric,
  via_longitude numeric,
  destination_latitude numeric,
  destination_longitude numeric,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  selected_driver_id text,
  driver_pseudo text
);

create index if not exists demo_ride_requests_created_at_idx
  on public.demo_ride_requests (created_at desc);
create index if not exists demo_ride_requests_status_created_at_idx
  on public.demo_ride_requests (status, created_at desc);

alter table public.demo_ride_requests enable row level security;
grant select, insert, update on public.demo_ride_requests to anon, authenticated;

create policy demo_ride_requests_public_select
  on public.demo_ride_requests for select to anon, authenticated
  using (true);
create policy demo_ride_requests_public_insert
  on public.demo_ride_requests for insert to anon, authenticated
  with check (true);
create policy demo_ride_requests_public_update
  on public.demo_ride_requests for update to anon, authenticated
  using (true) with check (true);

comment on table public.demo_ride_requests is 'Temporary publicly accessible MadaMove test rides; do not use for real customer data.';
