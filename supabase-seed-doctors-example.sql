-- Run this after creating doctor users through Supabase Auth.
-- Replace the placeholder UUIDs with ids from auth.users.

update public.profiles
set
  role = 'doctor',
  full_name = 'Dr. Amina Bellil',
  email = 'amina@example.com',
  phone = '+213 555 010 221'
where id = 'REPLACE_WITH_AMINA_AUTH_USER_ID';

insert into public.doctor_profiles (
  id,
  clinic_id,
  specialty,
  bio,
  license_number,
  consultation_price,
  accepts_new_patients,
  approval_required,
  is_verified
)
values (
  'REPLACE_WITH_AMINA_AUTH_USER_ID',
  '00000000-0000-0000-0000-000000000101',
  'Dentist',
  'General dentistry, cleanings, fillings, and urgent dental care.',
  'DZ-DENTIST-AMINA-001',
  2500,
  true,
  true,
  true
)
on conflict (id) do update set
  clinic_id = excluded.clinic_id,
  specialty = excluded.specialty,
  bio = excluded.bio,
  consultation_price = excluded.consultation_price,
  accepts_new_patients = excluded.accepts_new_patients,
  approval_required = excluded.approval_required,
  is_verified = excluded.is_verified;

insert into public.doctor_working_days (doctor_id, day_of_week, start_time, end_time, slot_minutes)
values
  ('REPLACE_WITH_AMINA_AUTH_USER_ID', 1, '09:00', '12:00', 60),
  ('REPLACE_WITH_AMINA_AUTH_USER_ID', 3, '09:00', '12:00', 60),
  ('REPLACE_WITH_AMINA_AUTH_USER_ID', 5, '14:00', '16:00', 60)
on conflict (doctor_id, day_of_week, start_time, end_time) do update set
  slot_minutes = excluded.slot_minutes,
  is_active = true;
