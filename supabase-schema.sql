create extension if not exists pgcrypto;

do $$
begin
  create type public.user_role as enum ('patient', 'doctor', 'admin');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.appointment_status as enum (
    'pending',
    'confirmed',
    'cancelled_by_patient',
    'cancelled_by_doctor',
    'completed',
    'no_show'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.queue_status as enum (
    'not_checked_in',
    'waiting',
    'checked_in',
    'in_consultation',
    'checked_out'
  );
exception
  when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'patient',
  patient_code text unique,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  avatar_url text,
  extra text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  address text not null default '',
  city text not null default '',
  wilaya text not null default '',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctor_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete set null,
  specialty text not null default '',
  bio text not null default '',
  license_number text unique,
  consultation_price integer,
  accepts_new_patients boolean not null default true,
  approval_required boolean not null default true,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctor_working_days (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctor_profiles(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_minutes integer not null default 30 check (slot_minutes between 5 and 240),
  is_active boolean not null default true,
  unique (doctor_id, day_of_week, start_time, end_time)
);

create table if not exists public.doctor_time_off (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctor_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id uuid references public.doctor_profiles(id) on delete set null,
  legacy_doctor_id text,
  clinic_id uuid references public.clinics(id) on delete set null,
  appointment_date date not null,
  appointment_time time not null,
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 240),
  status public.appointment_status not null default 'pending',
  queue_status public.queue_status not null default 'not_checked_in',
  queue_position integer,
  checked_in boolean not null default false,
  reason text not null default '',
  cancel_reason text,
  approved_at timestamptz,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (doctor_id, appointment_date, appointment_time),
  check (doctor_id is not null or legacy_doctor_id is not null)
);

create table if not exists public.queue_events (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  queue_status public.queue_status not null,
  queue_position integer,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null default 'Patient DZ yearly',
  price_da integer not null default 500,
  starts_on date not null default current_date,
  ends_on date not null default (current_date + interval '1 year')::date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace view public.booked_slots
with (security_invoker = false)
as
select
  doctor_id,
  appointment_date,
  appointment_time
from public.appointments
where doctor_id is not null
  and status in ('pending', 'confirmed');

grant select on public.booked_slots to anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.is_doctor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'doctor'
      and is_active = true
  );
$$;

create or replace function public.owns_doctor_profile(doctor_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() = doctor_profile_id;
$$;

create or replace function public.can_access_appointment(appointment_row public.appointments)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = appointment_row.patient_id
    or auth.uid() = appointment_row.doctor_id
    or public.is_admin();
$$;

alter table public.profiles enable row level security;
alter table public.clinics enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.doctor_working_days enable row level security;
alter table public.doctor_time_off enable row level security;
alter table public.appointments enable row level security;
alter table public.queue_events enable row level security;
alter table public.subscriptions enable row level security;
alter table public.admin_audit_logs enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Admins can read profiles" on public.profiles;
drop policy if exists "Admins can update profiles" on public.profiles;
drop policy if exists "Public can read verified doctor profile users" on public.profiles;
drop policy if exists "Public can read clinics" on public.clinics;
drop policy if exists "Admins can manage clinics" on public.clinics;
drop policy if exists "Public can read verified doctors" on public.doctor_profiles;
drop policy if exists "Doctors can insert own doctor profile" on public.doctor_profiles;
drop policy if exists "Doctors can update own doctor profile" on public.doctor_profiles;
drop policy if exists "Public can read active working days" on public.doctor_working_days;
drop policy if exists "Doctors can manage own working days" on public.doctor_working_days;
drop policy if exists "Doctors can read own time off" on public.doctor_time_off;
drop policy if exists "Doctors can manage own time off" on public.doctor_time_off;
drop policy if exists "Users can read own appointments" on public.appointments;
drop policy if exists "Users can insert own appointments" on public.appointments;
drop policy if exists "Users can update own appointments" on public.appointments;
drop policy if exists "Patients doctors and admins can read appointments" on public.appointments;
drop policy if exists "Patients can create own appointments" on public.appointments;
drop policy if exists "Patients doctors and admins can update appointments" on public.appointments;
drop policy if exists "Appointment participants can read queue events" on public.queue_events;
drop policy if exists "Doctors and admins can create queue events" on public.queue_events;
drop policy if exists "Users can read own subscriptions" on public.subscriptions;
drop policy if exists "Users can create own subscriptions" on public.subscriptions;
drop policy if exists "Admins can manage subscriptions" on public.subscriptions;
drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
drop policy if exists "Admins can create audit logs" on public.admin_audit_logs;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Public can read verified doctor profile users"
  on public.profiles for select
  using (
    role = 'doctor'
    and exists (
      select 1 from public.doctor_profiles dp
      where dp.id = profiles.id
        and dp.is_verified = true
        and dp.accepts_new_patients = true
    )
  );

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

create policy "Public can read clinics"
  on public.clinics for select
  using (true);

create policy "Admins can manage clinics"
  on public.clinics for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public can read verified doctors"
  on public.doctor_profiles for select
  using (is_verified = true or auth.uid() = id or public.is_admin());

create policy "Doctors can insert own doctor profile"
  on public.doctor_profiles for insert
  with check (auth.uid() = id);

create policy "Doctors can update own doctor profile"
  on public.doctor_profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

create policy "Public can read active working days"
  on public.doctor_working_days for select
  using (
    is_active = true
    or public.owns_doctor_profile(doctor_id)
    or public.is_admin()
  );

create policy "Doctors can manage own working days"
  on public.doctor_working_days for all
  using (public.owns_doctor_profile(doctor_id) or public.is_admin())
  with check (public.owns_doctor_profile(doctor_id) or public.is_admin());

create policy "Doctors can read own time off"
  on public.doctor_time_off for select
  using (public.owns_doctor_profile(doctor_id) or public.is_admin());

create policy "Doctors can manage own time off"
  on public.doctor_time_off for all
  using (public.owns_doctor_profile(doctor_id) or public.is_admin())
  with check (public.owns_doctor_profile(doctor_id) or public.is_admin());

create policy "Patients doctors and admins can read appointments"
  on public.appointments for select
  using (public.can_access_appointment(appointments));

create policy "Patients can create own appointments"
  on public.appointments for insert
  with check (
    auth.uid() = patient_id
    and (doctor_id is null or exists (
      select 1 from public.doctor_profiles dp
      where dp.id = appointments.doctor_id
        and dp.is_verified = true
    ))
  );

create policy "Patients doctors and admins can update appointments"
  on public.appointments for update
  using (public.can_access_appointment(appointments))
  with check (public.can_access_appointment(appointments));

create policy "Appointment participants can read queue events"
  on public.queue_events for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = queue_events.appointment_id
        and public.can_access_appointment(a)
    )
  );

create policy "Doctors and admins can create queue events"
  on public.queue_events for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.appointments a
      where a.id = queue_events.appointment_id
        and a.doctor_id = auth.uid()
    )
  );

create policy "Users can read own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users can create own subscriptions"
  on public.subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Admins can manage subscriptions"
  on public.subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  using (public.is_admin());

create policy "Admins can create audit logs"
  on public.admin_audit_logs for insert
  with check (public.is_admin());

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists doctor_profiles_specialty_idx on public.doctor_profiles(specialty);
create index if not exists doctor_profiles_clinic_idx on public.doctor_profiles(clinic_id);
create index if not exists doctor_working_days_doctor_idx on public.doctor_working_days(doctor_id, day_of_week);
create index if not exists appointments_patient_idx on public.appointments(patient_id, appointment_date);
create index if not exists appointments_doctor_idx on public.appointments(doctor_id, appointment_date);
create index if not exists appointments_status_idx on public.appointments(status);
create index if not exists queue_events_appointment_idx on public.queue_events(appointment_id, created_at);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id, is_active);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_clinics_updated_at on public.clinics;
create trigger set_clinics_updated_at
  before update on public.clinics
  for each row execute function public.set_updated_at();

drop trigger if exists set_doctor_profiles_updated_at on public.doctor_profiles;
create trigger set_doctor_profiles_updated_at
  before update on public.doctor_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_appointments_updated_at on public.appointments;
create trigger set_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

drop trigger if exists set_subscriptions_updated_at on public.subscriptions;
create trigger set_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

insert into public.clinics (id, name, phone, address, city, wilaya, latitude, longitude)
values
  ('00000000-0000-0000-0000-000000000101', 'Patient DZ Algiers Clinic', '+213 555 010 221', 'Algiers Center', 'Algiers', 'Algiers', 36.7538, 3.0588),
  ('00000000-0000-0000-0000-000000000102', 'Patient DZ Oran Clinic', '+213 555 019 410', 'Oran Center', 'Oran', 'Oran', 35.6971, -0.6308),
  ('00000000-0000-0000-0000-000000000103', 'Patient DZ Constantine Clinic', '+213 555 087 312', 'Constantine Center', 'Constantine', 'Constantine', 36.3650, 6.6147)
on conflict (id) do nothing;
