-- EASE Production PostgreSQL Schema (Supabase)
-- Run this in the Supabase SQL Editor before running supabase/seed.sql

create extension if not exists "pgcrypto";

create table if not exists public.brand_settings (
  id text primary key default 'default',
  name text not null default 'EASE',
  short_code text not null default 'EA',
  tagline text not null default 'Ramwadi Metro ↔ Kharadi IT Corridor',
  updated_at timestamptz not null default now()
);

create table if not exists public.corridors (
  id text primary key,
  label text not null,
  line_badge text not null,
  metro_interchange text not null,
  summary text not null
);

create table if not exists public.corridor_stops (
  id text primary key,
  corridor_id text not null references public.corridors(id) on delete cascade,
  name text not null,
  short_name text not null,
  zone text not null check (zone in ('METRO', 'TRANSIT', 'IT_PARK')),
  km_from_origin numeric(5,2) not null,
  eta_mins_from_origin integer not null,
  sort_order integer not null default 0
);

create table if not exists public.shuttles (
  id text primary key,
  corridor_id text not null references public.corridors(id) on delete cascade,
  route_label text not null,
  direction text not null check (direction in ('TO_IT_PARK', 'TO_METRO')),
  metro_sync_tag text not null,
  departure_time text not null,
  eta_arrival text not null,
  vehicle_type text not null,
  plate_number text not null,
  driver_name text not null,
  origin_stop_id text not null,
  destination_stop_id text not null,
  stops text[] not null,
  total_seats integer not null check (total_seats > 0),
  booked_seats integer not null default 0 check (booked_seats >= 0),
  fare_single integer not null,
  status text not null check (status in ('ON_TIME', 'BOARDING', 'IN_TRANSIT')),
  current_stop_index integer not null default 0
);

create table if not exists public.carpools (
  id text primary key,
  corridor_id text not null references public.corridors(id) on delete cascade,
  driver_name text not null,
  company text not null,
  email_domain text not null,
  verified boolean not null default false,
  vehicle text not null,
  origin text not null,
  destination_stop_id text not null,
  destination_name text not null,
  departure_time text not null,
  fare_per_seat integer not null,
  platform_fee integer not null default 12,
  total_seats integer not null,
  seats_available integer not null check (seats_available >= 0),
  women_only boolean not null default false,
  route_note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id text primary key,
  code text unique not null,
  corridor_id text not null references public.corridors(id),
  kind text not null check (kind in ('FEEDER_SINGLE', 'FEEDER_PASS', 'CARPOOL')),
  trip_id text not null,
  trip_title text not null,
  route_summary text not null,
  departure_time text not null,
  passenger_name text not null,
  passenger_email text not null,
  company_name text not null,
  corporate_verified boolean not null default false,
  pickup_stop text not null,
  drop_stop text not null,
  amount_paid integer not null default 0,
  payment_method text not null check (payment_method in ('UPI_INTENT', 'MONTHLY_PASS', 'CORP_SUBSIDY', 'RAZORPAY')),
  razorpay_order_id text,
  razorpay_payment_id text,
  co2_saved_kg numeric(5,2) not null default 1.4,
  status text not null check (status in ('CONFIRMED', 'BOARDED')) default 'CONFIRMED',
  created_at timestamptz not null default now()
);

create table if not exists public.monthly_passes (
  id text primary key,
  code text unique not null,
  corridor_id text not null references public.corridors(id),
  holder_name text not null,
  holder_email text not null,
  company_name text not null,
  price_inr integer not null,
  valid_until date not null,
  status text not null check (status in ('ACTIVE', 'EXPIRED')) default 'ACTIVE',
  razorpay_payment_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.corporates (
  id text primary key,
  company_name text not null,
  domain text not null,
  it_park text not null,
  active_employees integer not null default 0,
  monthly_seats_plan integer not null,
  monthly_spend_inr integer not null,
  co2_saved_kg_month integer not null,
  created_at timestamptz not null default now()
);

-- Atomic seat reservation RPCs to prevent race conditions
create or replace function public.reserve_shuttle_seat(p_shuttle_id text)
returns boolean
language plpgsql
security definer
as $$
declare
  updated_rows integer;
begin
  update public.shuttles
  set booked_seats = booked_seats + 1
  where id = p_shuttle_id and booked_seats < total_seats;
  get diagnostics updated_rows = row_count;
  return updated_rows = 1;
end;
$$;

create or replace function public.reserve_carpool_seat(p_carpool_id text)
returns boolean
language plpgsql
security definer
as $$
declare
  updated_rows integer;
begin
  update public.carpools
  set seats_available = seats_available - 1
  where id = p_carpool_id and seats_available > 0;
  get diagnostics updated_rows = row_count;
  return updated_rows = 1;
end;
$$;
