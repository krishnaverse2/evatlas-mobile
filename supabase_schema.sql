-- ============================================================================
-- EVATLAS – PRODUCTION SUPABASE SQL SCHEMA (IDEMPOTENT / RE-RUN SAFE)
-- Smart EV Charging, Realtime SOS Emergency Mesh & Fleet Management
-- ============================================================================

-- 1. Enable Required Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "postgis";

-- ----------------------------------------------------------------------------
-- 2. User Profiles Table (Linked with Supabase Auth auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text unique not null,
  phone text,
  avatar_url text,
  location text default 'Pune, Maharashtra',
  selected_connector text default 'CCS2 · Fast DC 60 kW',
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- Trigger to automatically handle profile creation when user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, phone, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Vehicles Fleet Garage Table
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id text primary key default ('veh_' || substr(md5(random()::text), 1, 10)),
  user_id uuid references public.profiles(id) on delete cascade,
  make text not null,
  model text not null,
  year int default 2024,
  battery_kwh numeric(6,2) not null default 45.0,
  range_km int not null default 350,
  connectors text[] default ARRAY['CCS2', 'Type 2']::text[],
  image text default 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
  reg_number text,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- ----------------------------------------------------------------------------
-- 4. EV Charging Stations Table (with PostGIS Geospatial Point)
-- ----------------------------------------------------------------------------
create table if not exists public.stations (
  id text primary key,
  name text not null,
  operator text not null,
  address text not null,
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  geom geography(Point, 4326) generated always as (st_setsrid(st_makepoint(lng, lat), 4326)) stored,
  connectors jsonb default '[]'::jsonb,
  price numeric(6,2) not null default 18.00,
  rating numeric(2,1) default 4.8,
  open_247 boolean default true,
  total_ports int default 4,
  available_ports int default 3,
  amenities text[] default ARRAY['Restroom', 'Café', 'WiFi']::text[],
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- Index for high-speed spatial proximity searches
create index if not exists idx_stations_geom on public.stations using gist (geom);

-- Geospatial RPC function to find stations within radius
create or replace function public.get_stations_within_radius(
  user_lat double precision,
  user_lng double precision,
  radius_km double precision default 50.0
)
returns table (
  id text,
  name text,
  operator text,
  address text,
  lat numeric,
  lng numeric,
  price numeric,
  rating numeric,
  open_247 boolean,
  total_ports int,
  available_ports int,
  distance_km double precision
) as $$
begin
  return query
  select
    s.id,
    s.name,
    s.operator,
    s.address,
    s.lat,
    s.lng,
    s.price,
    s.rating,
    s.open_247,
    s.total_ports,
    s.available_ports,
    st_distance(s.geom, st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography) / 1000.0 as distance_km
  from public.stations s
  where st_dwithin(s.geom, st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography, radius_km * 1000.0)
  order by distance_km asc;
end;
$$ language plpgsql stable;

-- ----------------------------------------------------------------------------
-- 5. Realtime Peer-to-Peer SOS Emergency Mesh Table
-- ----------------------------------------------------------------------------
create table if not exists public.sos_alerts (
  id text primary key,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_vehicle text not null,
  sender_phone text not null,
  type text not null default 'battery' check (type in ('battery', 'breakdown', 'accident', 'medical')),
  label text not null,
  note text,
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  address text,
  status text not null default 'broadcasting' check (status in ('broadcasting', 'accepted', 'resolved', 'cancelled')),
  accepted_by_id uuid references public.profiles(id) on delete set null,
  accepted_by_name text,
  accepted_by_vehicle text,
  accepted_by_phone text,
  accepted_by_eta int,
  accepted_by_distance numeric(5,2),
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- Index on active broadcasting alerts
create index if not exists idx_sos_alerts_status on public.sos_alerts(status);

-- ----------------------------------------------------------------------------
-- 6. Saved Trips Planner History
-- ----------------------------------------------------------------------------
create table if not exists public.saved_trips (
  id text primary key default ('trip_' || substr(md5(random()::text), 1, 10)),
  user_id uuid references public.profiles(id) on delete cascade,
  origin text not null,
  destination text not null,
  distance_km numeric(6,2) not null,
  drive_min int not null,
  kwh_used numeric(5,2) not null,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- ----------------------------------------------------------------------------
-- 7. Emergency ICE Contacts
-- ----------------------------------------------------------------------------
create table if not exists public.emergency_contacts (
  id text primary key default ('ec_' || substr(md5(random()::text), 1, 10)),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  phone text not null,
  relation text default 'Family',
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- ----------------------------------------------------------------------------
-- 8. Saved User Locations / Places
-- ----------------------------------------------------------------------------
create table if not exists public.saved_locations (
  id text primary key default ('loc_' || substr(md5(random()::text), 1, 10)),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  address text not null,
  icon text default 'home',
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES (DROP IF EXISTS + RECREATE)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.stations enable row level security;
alter table public.sos_alerts enable row level security;
alter table public.saved_trips enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.saved_locations enable row level security;

-- Profiles Policies
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone" on public.profiles for select using (true);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);

-- Vehicles Policies
drop policy if exists "Vehicles select policy" on public.vehicles;
create policy "Vehicles select policy" on public.vehicles for select using (user_id is null or auth.uid() = user_id);

drop policy if exists "Vehicles insert policy" on public.vehicles;
create policy "Vehicles insert policy" on public.vehicles for insert with check (user_id is null or auth.uid() = user_id);

drop policy if exists "Vehicles update policy" on public.vehicles;
create policy "Vehicles update policy" on public.vehicles for update using (user_id is null or auth.uid() = user_id);

drop policy if exists "Vehicles delete policy" on public.vehicles;
create policy "Vehicles delete policy" on public.vehicles for delete using (user_id is null or auth.uid() = user_id);

-- Stations Policies
drop policy if exists "Stations are viewable by everyone" on public.stations;
create policy "Stations are viewable by everyone" on public.stations for select using (true);

-- SOS Alerts Policies
drop policy if exists "SOS alerts are viewable by everyone" on public.sos_alerts;
create policy "SOS alerts are viewable by everyone" on public.sos_alerts for select using (true);

drop policy if exists "Anyone can broadcast SOS alert" on public.sos_alerts;
create policy "Anyone can broadcast SOS alert" on public.sos_alerts for insert with check (true);

drop policy if exists "Anyone can update SOS alert status" on public.sos_alerts;
create policy "Anyone can update SOS alert status" on public.sos_alerts for update using (true);

-- Saved Trips & Emergency Contacts Policies
drop policy if exists "Saved trips policy" on public.saved_trips;
create policy "Saved trips policy" on public.saved_trips for all using (user_id is null or auth.uid() = user_id);

drop policy if exists "Emergency contacts policy" on public.emergency_contacts;
create policy "Emergency contacts policy" on public.emergency_contacts for all using (user_id is null or auth.uid() = user_id);

drop policy if exists "Saved locations policy" on public.saved_locations;
create policy "Saved locations policy" on public.saved_locations for all using (user_id is null or auth.uid() = user_id);

-- ============================================================================
-- 10. ENABLE SUPABASE REALTIME REPLICATION (SAFE CHECK)
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sos_alerts'
  ) then
    alter publication supabase_realtime add table public.sos_alerts;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'stations'
  ) then
    alter publication supabase_realtime add table public.stations;
  end if;
exception when others then
  null;
end $$;

-- ============================================================================
-- 11. GRANT API ROLES PERMISSION (POSTGREST ACCESS)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

-- ============================================================================
-- 12. INITIAL SEED DATA
-- ============================================================================
insert into public.stations (id, name, operator, address, lat, lng, price, rating, open_247, total_ports, available_ports, amenities, connectors)
values
  ('s1', 'Tata Power EZ Charge - FC Road', 'Tata Power', 'Fergusson College Rd, Shivajinagar, Pune', 18.5204, 73.8415, 18.50, 4.8, true, 6, 4, ARRAY['Restroom', 'Café', 'WiFi'], '[{"type": "CCS2", "kw": 60, "avail": true, "total": 4}, {"type": "Type 2", "kw": 22, "avail": true, "total": 2}]'::jsonb),
  ('s2', 'Jio-bp pulse - Baner Highway Hub', 'Jio-bp pulse', 'Mumbai-Bangalore Hwy, Baner, Pune', 18.5590, 73.7868, 19.00, 4.7, true, 8, 6, ARRAY['Food Court', 'Restroom', 'EV Lounge'], '[{"type": "CCS2", "kw": 120, "avail": true, "total": 6}, {"type": "CHAdeMO", "kw": 50, "avail": true, "total": 2}]'::jsonb),
  ('s3', 'Statiq Fast Hub - Hinjawadi Phase 1', 'Statiq', 'Tech Park, Hinjawadi Phase 1, Pune', 18.5913, 73.7389, 17.50, 4.9, true, 4, 2, ARRAY['Restroom', 'Coffee Shop'], '[{"type": "CCS2", "kw": 60, "avail": true, "total": 4}]'::jsonb),
  ('s4', 'Zeon Charging - Expressway Gateway Plaza', 'Zeon Electric', 'Old Pune-Mumbai Hwy, Urse Toll, Pune', 18.7210, 73.6521, 21.00, 4.9, true, 10, 8, ARRAY['Restaurant', 'Restroom', 'Play Area'], '[{"type": "CCS2", "kw": 150, "avail": true, "total": 8}, {"type": "Type 2", "kw": 22, "avail": true, "total": 2}]'::jsonb)
on conflict (id) do nothing;
