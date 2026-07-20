# Patient DZ

A mobile-first static prototype for the Patient DZ patient dashboard.

Open `index.html` in a browser to use the app.

## Supabase setup

1. Create a Supabase project.
2. In Supabase, open SQL Editor and run `supabase-schema.sql`.
3. Open Authentication > Providers > Email and keep Confirm email enabled.
4. Add your local URL, for example `http://127.0.0.1:5173`, in Authentication > URL Configuration.
5. Paste your project URL and anon key into `supabase-config.js`.

The app uses Supabase Auth for create account, login, logout, forgot password,
and email confirmation. Profiles and appointments are stored in Supabase with
row level security so users can only access their own records.

## Shared platform database

The schema is designed for the patient website, doctor platform, and admin
platform in the same Supabase project.

- `profiles` stores all authenticated users with a `role`: `patient`, `doctor`, or `admin`.
- `doctor_profiles`, `doctor_working_days`, and `doctor_time_off` power the doctor platform.
- `clinics` stores clinic location/contact data shared by doctors and patients.
- `appointments` supports patient bookings, doctor approval, cancellation, check-in, and queue state.
- `queue_events` stores doctor/admin queue updates for audit/history.
- `subscriptions` stores the 500 DA yearly patient plan.
- `admin_audit_logs` gives the admin platform a place to record important changes.

To make someone an admin after they sign up, update their profile role in the
Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'admin@example.com';
```

To make someone a doctor, set their role to `doctor`, then insert a matching
row into `doctor_profiles` using the same user id.

## When to fill the variables

Fill `supabase-config.js` only after you have completed these Supabase steps:

1. Run `supabase-schema.sql` successfully in the SQL Editor.
2. Enable email confirmation in Authentication > Providers > Email.
3. Add your local URL, `http://127.0.0.1:5173`, to Authentication URL settings.
4. Copy the Project URL and anon public key from Project Settings > API.

Then update:

```js
window.PatientDZSupabase = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  anonKey: "YOUR_ANON_PUBLIC_KEY",
};
```

Before those variables are filled, the website intentionally shows a setup
message and uses local preview data only. After they are filled, auth, profiles,
subscriptions, doctors, availability, appointments, cancellations, check-in,
and queue status use Supabase.

## Doctor data

Doctor search and availability now come from Supabase:

- `doctor_profiles` stores doctor details and verification status.
- `profiles` stores doctor names, email, and phone.
- `clinics` stores location and contact data.
- `doctor_working_days` generates bookable time slots.
- `appointments` blocks already-booked slots.

Use `supabase-seed-doctors-example.sql` as a template after creating doctor
Auth users. Replace the placeholder UUIDs with real `auth.users.id` values.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import the GitHub repository in Vercel.
3. Add these Vercel environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
4. Deploy.
5. Copy the Vercel production URL.
6. In Supabase Authentication URL Configuration:
   - Set Site URL to the Vercel production URL.
   - Add the Vercel production URL to Redirect URLs.

The Vercel build writes `dist/supabase-config.js` automatically from those
environment variables.
