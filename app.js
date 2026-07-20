const today = new Date();
today.setHours(9, 0, 0, 0);

const fallbackDoctors = [
  {
    id: "doc-1",
    name: "Dr. Amina Bellil",
    specialty: "Dentist",
    location: "Algiers",
    bio: "General dentistry, cleanings, fillings, and urgent dental care.",
    days: [1, 3, 5],
    slots: ["09:00", "10:00", "11:00", "14:00", "15:00"],
    booked: ["10:00"],
    contact: "+213 555 010 221",
  },
  {
    id: "doc-2",
    name: "Dr. Karim Haddad",
    specialty: "Cardiologist",
    location: "Oran",
    bio: "Heart checks, ECG review, blood pressure follow-up, and prevention.",
    days: [0, 2, 4],
    slots: ["08:30", "09:30", "12:00", "13:30", "16:00"],
    booked: ["12:00"],
    contact: "+213 555 019 410",
  },
  {
    id: "doc-3",
    name: "Dr. Samia Rezzoug",
    specialty: "Dermatologist",
    location: "Constantine",
    bio: "Skin, acne, mole checks, hair concerns, and treatment follow-up.",
    days: [2, 4, 6],
    slots: ["09:00", "11:00", "13:00", "15:00"],
    booked: ["13:00"],
    contact: "+213 555 087 312",
  },
  {
    id: "doc-4",
    name: "Dr. Yacine Merabet",
    specialty: "Pediatrician",
    location: "Setif",
    bio: "Child visits, vaccines, growth checks, fever, and family guidance.",
    days: [1, 2, 3, 4],
    slots: ["08:00", "09:00", "10:00", "11:00", "14:00"],
    booked: ["09:00", "11:00"],
    contact: "+213 555 002 651",
  },
];

let doctors = fallbackDoctors;

const defaultState = {
  profile: {
    id: "P-2026-1048",
    name: "Amani Ziane",
    email: "amani@example.com",
    phone: "+213 555 123 456",
    extra: "",
  },
  appointments: [
    makeAppointment("appt-1", "doc-1", 0, "09:00", "confirmed", 6),
    makeAppointment("appt-2", "doc-2", 5, "13:30", "confirmed", null),
    makeAppointment("appt-3", "doc-3", -8, "15:00", "cancelled", null),
  ],
  queueStatus: "waiting",
};

const supabaseSettings = window.PatientDZSupabase || {};
const supabaseReady =
  window.supabase &&
  supabaseSettings.url &&
  supabaseSettings.anonKey &&
  !supabaseSettings.url.includes("YOUR_") &&
  !supabaseSettings.anonKey.includes("YOUR_");
const supabaseClient = supabaseReady ? window.supabase.createClient(supabaseSettings.url, supabaseSettings.anonKey) : null;
let currentUser = null;
let state = loadState();
let currentScreen = "start";
let searchQuery = "";
let selectedSpecialty = "All";
let selectedLocation = "All";
let selectedDoctorId = null;
let selectedDateIso = null;
let selectedSlot = null;
let appointmentFilter = "All";

const screens = {
  start: document.getElementById("start-screen"),
  signup: document.getElementById("signup-screen"),
  login: document.getElementById("login-screen"),
  forgot: document.getElementById("forgot-screen"),
  home: document.getElementById("home-screen"),
  search: document.getElementById("search-screen"),
  booking: document.getElementById("booking-screen"),
  appointments: document.getElementById("appointments-screen"),
  queue: document.getElementById("queue-screen"),
  profile: document.getElementById("profile-screen"),
};

const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalActions = document.getElementById("modal-actions");

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => navigate(button.dataset.target));
});

initApp();

async function initApp() {
  render();

  if (!supabaseClient) {
    navigate("start");
    toast("Add Supabase URL and anon key in supabase-config.js");
    return;
  }

  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    toast(error.message);
    navigate("start");
    return;
  }

  currentUser = data.session?.user || null;
  if (currentUser) {
    await loadCloudState();
    render();
    navigate("home");
  } else {
    navigate("start");
  }

  supabaseClient.auth.onAuthStateChange(async (_event, session) => {
    currentUser = session?.user || null;
    if (currentUser) {
      await loadCloudState();
      render();
    }
  });
}

function makeAppointment(id, doctorId, offsetDays, time, status, queuePosition) {
  const date = new Date(today);
  date.setDate(today.getDate() + offsetDays);
  return {
    id,
    doctorId,
    date: toIsoDate(date),
    time,
    status,
    queuePosition,
    checkedIn: queuePosition !== null,
  };
}

function loadState() {
  const stored = localStorage.getItem("patientdz-state");
  if (!stored) return structuredClone(defaultState);

  try {
    return { ...structuredClone(defaultState), ...JSON.parse(stored) };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem("patientdz-state", JSON.stringify(state));
}

async function loadCloudState() {
  if (!supabaseClient || !currentUser) return;

  await loadDoctorsFromSupabase();

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (profileError) {
    toast(profileError.message);
    return;
  }

  if (profile) {
    state.profile = {
      id: profile.patient_code,
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      extra: profile.extra || "",
    };
  } else {
    state.profile = {
      ...state.profile,
      id: makePatientCode(),
      name: currentUser.user_metadata?.full_name || state.profile.name,
      email: currentUser.email || state.profile.email,
      phone: currentUser.user_metadata?.phone || state.profile.phone,
    };
    await saveProfileToSupabase();
    await ensureSubscriptionToSupabase();
  }

  const { data: appointments, error: appointmentsError } = await supabaseClient
    .from("appointments")
    .select("*")
    .eq("patient_id", currentUser.id)
    .order("appointment_date", { ascending: true })
    .order("appointment_time", { ascending: true });

  if (appointmentsError) {
    toast(appointmentsError.message);
    return;
  }

  state.appointments = appointments.map(fromSupabaseAppointment);
  saveState();
}

async function ensureSubscriptionToSupabase() {
  if (!supabaseClient || !currentUser) return;

  const { data: existing, error: readError } = await supabaseClient
    .from("subscriptions")
    .select("id")
    .eq("user_id", currentUser.id)
    .eq("is_active", true)
    .maybeSingle();

  if (readError) {
    toast(readError.message);
    return;
  }

  if (existing) return;

  const { error } = await supabaseClient.from("subscriptions").insert({
    user_id: currentUser.id,
    plan_name: "Patient DZ yearly",
    price_da: 500,
  });

  if (error) toast(error.message);
}

async function loadDoctorsFromSupabase() {
  if (!supabaseClient) return;

  const { data, error } = await supabaseClient
    .from("doctor_profiles")
    .select(`
      id,
      specialty,
      bio,
      consultation_price,
      profiles:profiles!doctor_profiles_id_fkey(full_name, email, phone),
      clinics(id, name, phone, address, city, wilaya, latitude, longitude),
      doctor_working_days(day_of_week, start_time, end_time, slot_minutes, is_active)
    `)
    .eq("is_verified", true)
    .eq("accepts_new_patients", true)
    .order("specialty", { ascending: true });

  if (error) {
    toast(error.message);
    return;
  }

  doctors = data.length ? data.map(fromSupabaseDoctor) : [];
  await loadBookedSlotsFromSupabase();
  selectedDoctorId = doctors.some((doctor) => doctor.id === selectedDoctorId) ? selectedDoctorId : doctors[0]?.id || null;
}

async function loadBookedSlotsFromSupabase() {
  if (!supabaseClient || !doctors.length) return;

  const startDate = toIsoDate(today);
  const endDate = toIsoDate(addDays(today, 10));
  const doctorIds = doctors.map((doctor) => doctor.id).filter(isUuid);
  if (!doctorIds.length) return;

  const { data, error } = await supabaseClient
    .from("booked_slots")
    .select("doctor_id, appointment_date, appointment_time")
    .in("doctor_id", doctorIds)
    .gte("appointment_date", startDate)
    .lte("appointment_date", endDate);

  if (error) {
    toast(error.message);
    return;
  }

  doctors = doctors.map((doctor) => ({
    ...doctor,
    bookedByDate: Object.fromEntries(
      data
        .filter((appointment) => appointment.doctor_id === doctor.id)
        .map((appointment) => [
          `${appointment.appointment_date}-${String(appointment.appointment_time).slice(0, 5)}`,
          true,
        ]),
    ),
  }));
}

async function saveProfileToSupabase() {
  if (!supabaseClient || !currentUser) return;

  const { error } = await supabaseClient.from("profiles").upsert({
    id: currentUser.id,
    patient_code: state.profile.id,
    full_name: state.profile.name,
    email: state.profile.email,
    phone: state.profile.phone,
    extra: state.profile.extra || "",
    updated_at: new Date().toISOString(),
  });

  if (error) toast(error.message);
}

async function insertAppointmentToSupabase(appointment) {
  if (!supabaseClient || !currentUser) return appointment;

  const { data, error } = await supabaseClient
    .from("appointments")
    .insert(toSupabaseAppointment(appointment))
    .select()
    .single();

  if (error) {
    toast(error.message);
    return null;
  }

  return fromSupabaseAppointment(data);
}

async function updateAppointmentInSupabase(appointment) {
  if (!supabaseClient || !currentUser) return;

  const { error } = await supabaseClient
    .from("appointments")
    .update(toSupabaseAppointment(appointment))
    .eq("id", appointment.id)
    .eq("patient_id", currentUser.id);

  if (error) toast(error.message);
}

function toSupabaseAppointment(appointment) {
  const doctorIdIsUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appointment.doctorId);
  const doctor = findDoctor(appointment.doctorId);
  return {
    patient_id: currentUser.id,
    doctor_id: doctorIdIsUuid ? appointment.doctorId : null,
    legacy_doctor_id: doctorIdIsUuid ? null : appointment.doctorId,
    clinic_id: doctorIdIsUuid ? doctor?.clinicId || null : null,
    appointment_date: appointment.date,
    appointment_time: appointment.time,
    status: toSupabaseStatus(appointment.status),
    queue_status: toSupabaseQueueStatus(appointment.queueStatus || state.queueStatus),
    queue_position: appointment.queuePosition,
    checked_in: appointment.checkedIn,
    updated_at: new Date().toISOString(),
  };
}

function fromSupabaseDoctor(doctor) {
  const workingDays = doctor.doctor_working_days?.filter((day) => day.is_active) || [];
  const days = [...new Set(workingDays.map((day) => day.day_of_week))];
  const slots = [...new Set(workingDays.flatMap(makeSlotsFromWorkingDay))].sort();
  const clinic = doctor.clinics || {};
  const profile = doctor.profiles || {};

  return {
    id: doctor.id,
    clinicId: clinic.id,
    name: profile.full_name || "Doctor",
    specialty: doctor.specialty || "Doctor",
    location: clinic.city || clinic.wilaya || "Algeria",
    bio: doctor.bio || "Verified Patient DZ doctor.",
    days,
    slots,
    workingDays: workingDays.map((day) => ({
      dayOfWeek: day.day_of_week,
      slots: makeSlotsFromWorkingDay(day),
    })),
    booked: [],
    contact: clinic.phone || profile.phone || profile.email || "Contact unavailable",
    address: clinic.address || "",
    price: doctor.consultation_price,
  };
}

function makeSlotsFromWorkingDay(day) {
  const slots = [];
  const start = timeToMinutes(day.start_time);
  const end = timeToMinutes(day.end_time);
  const step = Number(day.slot_minutes) || 30;

  for (let minutes = start; minutes + step <= end; minutes += step) {
    slots.push(minutesToTime(minutes));
  }

  return slots;
}

function fromSupabaseAppointment(appointment) {
  return {
    id: appointment.id,
    doctorId: appointment.doctor_id || appointment.legacy_doctor_id,
    date: appointment.appointment_date,
    time: String(appointment.appointment_time).slice(0, 5),
    status: fromSupabaseStatus(appointment.status),
    queuePosition: appointment.queue_position,
    checkedIn: appointment.checked_in,
    queueStatus: fromSupabaseQueueStatus(appointment.queue_status),
  };
}

function render() {
  renderStart();
  renderSignup();
  renderLogin();
  renderForgot();
  renderHome();
  renderSearch();
  renderBooking();
  renderAppointments();
  renderQueue();
  renderProfile();
}

function navigate(screen) {
  currentScreen = screen;
  const authScreen = ["start", "signup", "login", "forgot"].includes(screen);
  Object.entries(screens).forEach(([name, element]) => {
    element.classList.toggle("active", name === screen);
  });
  document.querySelector(".tabbar").classList.toggle("hidden", authScreen);
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.target === screen || (screen === "booking" && button.dataset.target === "search"));
  });
  screens[screen].scrollTop = 0;
}

function renderStart() {
  screens.start.innerHTML = `
    <div class="auth-page">
      <section class="start-hero">
        <img class="start-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <p class="eyebrow">Since 2026</p>
        <h1 id="start-title">Healthcare bookings made simple.</h1>
        <p>Patient DZ helps patients in Algeria find doctors, book appointments, check in, and follow their queue from one mobile-first web app.</p>
      </section>

      <section class="feature-panel" aria-label="Features and price">
        <div class="row">
          <h2>Features</h2>
          <span class="price">500 DA / year</span>
        </div>
        <ul class="feature-list">
          <li>Search doctors and dentists by specialty or city.</li>
          <li>Book available appointment slots without calling.</li>
          <li>Track pending, upcoming, past, and canceled visits.</li>
          <li>Check in and follow your queue position.</li>
        </ul>
      </section>

      <div class="auth-actions">
        <button class="button" data-nav="signup">Create Account</button>
        <button class="ghost" data-nav="login">Already Have an Account</button>
      </div>

      <button class="link-button contact-link" data-action="contact-us">Contact Us</button>
    </div>
  `;

  bindCommonActions(screens.start);
}

function renderSignup() {
  screens.signup.innerHTML = `
    <div class="auth-page">
      <section class="auth-card">
        <img class="auth-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <h1 id="signup-title">Create account</h1>
        <p class="meta">Start using Patient DZ for 500 DA a year.</p>
        <form class="auth-form" data-auth-form="signup">
          <div class="field">
            <label for="signup-name">Full name</label>
            <input id="signup-name" name="name" autocomplete="name" required />
          </div>
          <div class="field">
            <label for="signup-email">Email</label>
            <input id="signup-email" name="email" type="email" autocomplete="email" required />
          </div>
          <div class="field">
            <label for="signup-phone">Phone</label>
            <input id="signup-phone" name="phone" autocomplete="tel" required />
          </div>
          <div class="field">
            <label for="signup-password">Password</label>
            <input id="signup-password" name="password" type="password" autocomplete="new-password" required />
          </div>
          <button class="button" type="submit">Sign In</button>
        </form>
        <p class="auth-switch">Already have an account? <button class="link-button" data-nav="login">Log in</button></p>
      </section>
    </div>
  `;

  screens.signup.querySelector("[data-auth-form='signup']").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireSupabase()) return;
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const email = form.get("email").trim();
    const phone = form.get("phone").trim();
    const password = form.get("password");
    const { error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.href.split("#")[0],
        data: { full_name: name, phone },
      },
    });

    if (error) {
      toast(error.message);
      return;
    }

    state.profile = { ...state.profile, id: makePatientCode(), name, email, phone };
    saveState();
    showModal(
      "Confirm your email",
      `<p>We sent a confirmation link to ${escapeHtml(email)}. Open it, then log in to continue.</p>`,
      [["Log in", "button", () => {
        closeModal();
        navigate("login");
      }]],
    );
  });
  bindCommonActions(screens.signup);
}

function renderLogin() {
  screens.login.innerHTML = `
    <div class="auth-page">
      <section class="auth-card">
        <img class="auth-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <h1 id="login-title">Log in</h1>
        <p class="meta">Welcome back to Patient DZ.</p>
        <form class="auth-form" data-auth-form="login">
          <div class="field">
            <label for="login-email">Email</label>
            <input id="login-email" name="email" type="email" autocomplete="email" required />
          </div>
          <div class="field">
            <label for="login-password">Password</label>
            <input id="login-password" name="password" type="password" autocomplete="current-password" required />
          </div>
          <button class="button" type="submit">Log In</button>
        </form>
        <button class="link-button" data-nav="forgot">Forgot password?</button>
        <p class="auth-switch">Don't have an account? <button class="link-button" data-nav="signup">Create account</button></p>
      </section>
    </div>
  `;

  screens.login.querySelector("[data-auth-form='login']").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireSupabase()) return;
    const form = new FormData(event.currentTarget);
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: form.get("email").trim(),
      password: form.get("password"),
    });

    if (error) {
      toast(error.message);
      return;
    }

    currentUser = data.user;
    await loadCloudState();
    render();
    navigate("home");
    toast("Logged in");
  });
  bindCommonActions(screens.login);
}

function renderForgot() {
  screens.forgot.innerHTML = `
    <div class="auth-page">
      <section class="auth-card">
        <img class="auth-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <h1 id="forgot-title">Reset password</h1>
        <p class="meta">Enter your email to prepare a password reset flow.</p>
        <form class="auth-form" data-auth-form="forgot">
          <div class="field">
            <label for="forgot-email">Email</label>
            <input id="forgot-email" name="email" type="email" autocomplete="email" required />
          </div>
          <button class="button" type="submit">Send Reset Link</button>
        </form>
        <p class="auth-switch">Remembered it? <button class="link-button" data-nav="login">Log in</button></p>
      </section>
    </div>
  `;

  screens.forgot.querySelector("[data-auth-form='forgot']").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireSupabase()) return;
    const form = new FormData(event.currentTarget);
    const email = form.get("email").trim();
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.href.split("#")[0],
    });

    if (error) {
      toast(error.message);
      return;
    }

    toast("Password reset email sent");
    navigate("login");
  });
  bindCommonActions(screens.forgot);
}

function renderHome() {
  const todayAppointment = activeAppointments().find((appointment) => appointment.date === toIsoDate(today));
  const upcoming = activeAppointments().filter((appointment) => appointment.date >= toIsoDate(today));

  screens.home.innerHTML = `
    <div class="hero">
      <div class="page-head">
        <div>
          <p class="eyebrow">Patient Dashboard</p>
          <h1 id="home-title">Welcome, ${escapeHtml(firstName(state.profile.name))}</h1>
          <p>Manage appointments and follow your place in the queue.</p>
        </div>
      </div>

      <section class="summary-panel" aria-label="Today's appointment">
        <div class="row">
          <h2>Today's Appointment</h2>
          ${todayAppointment ? statusBadge(todayAppointment) : ""}
        </div>
        ${todayAppointment ? appointmentSummary(todayAppointment) : `<p class="empty">No appointment today.</p>`}
        ${
          todayAppointment
            ? `<div class="actions">
                <button class="button" data-action="checkin" data-id="${todayAppointment.id}">Check In</button>
                <button class="ghost" data-nav="queue">Queue</button>
              </div>`
            : `<button class="button" data-nav="search">Search Doctors</button>`
        }
      </section>

      <div class="quick-grid">
        <button class="quick-card" data-nav="appointments">
          ${iconList()}
          <strong>See appointments</strong>
          <span class="meta">${upcoming.length} upcoming or pending</span>
        </button>
        <button class="quick-card" data-nav="search">
          ${iconSearch()}
          <strong>Search doctors</strong>
          <span class="meta">Find doctors across Algeria</span>
        </button>
      </div>
    </div>
  `;

  bindCommonActions(screens.home);
}

function renderSearch() {
  if (!doctors.length) {
    screens.search.innerHTML = `
      <div class="page-head">
        <div>
          <h1 id="search-title">Search doctors</h1>
          <p>No verified doctors are available yet. Add doctor records in Supabase or the doctor platform.</p>
        </div>
      </div>
      <p class="empty">Doctor directory is connected to Supabase and waiting for verified doctors.</p>
    `;
    return;
  }

  const specialties = ["All", ...new Set(doctors.map((doctor) => doctor.specialty))];
  const locations = ["All", ...new Set(doctors.map((doctor) => doctor.location))];
  const filteredDoctors = doctors.filter((doctor) => {
    const text = `${doctor.name} ${doctor.specialty} ${doctor.location}`.toLowerCase();
    return (
      text.includes(searchQuery.toLowerCase()) &&
      (selectedSpecialty === "All" || doctor.specialty === selectedSpecialty) &&
      (selectedLocation === "All" || doctor.location === selectedLocation)
    );
  });

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId) || filteredDoctors[0];
  selectedDoctorId = selectedDoctor?.id || null;

  screens.search.innerHTML = `
    <div class="page-head">
      <div>
        <h1 id="search-title">Search doctors</h1>
        <p>Find doctors and dentists all around Algeria.</p>
      </div>
    </div>
    <div class="filters">
      <label class="search-field">
        ${iconSearch()}
        <input id="doctor-search" value="${escapeHtml(searchQuery)}" placeholder="Search by doctor, specialty, city" />
      </label>
      <div class="filter-row">
        <select id="specialty-filter" aria-label="Specialty">${options(specialties, selectedSpecialty)}</select>
        <select id="location-filter" aria-label="Location">${options(locations, selectedLocation)}</select>
      </div>
    </div>
    <div class="result-grid">
      ${filteredDoctors.map(doctorCard).join("") || `<p class="empty">No doctors match these filters.</p>`}
    </div>
  `;

  document.getElementById("doctor-search").addEventListener("input", (event) => {
    searchQuery = event.target.value;
    renderSearch();
  });
  document.getElementById("specialty-filter").addEventListener("change", (event) => {
    selectedSpecialty = event.target.value;
    selectedDoctorId = null;
    renderSearch();
  });
  document.getElementById("location-filter").addEventListener("change", (event) => {
    selectedLocation = event.target.value;
    selectedDoctorId = null;
    renderSearch();
  });
  bindCommonActions(screens.search);
}

function doctorCard(doctor) {
  return `
    <article class="doctor-card">
      <div class="row doctor-card-head">
        <div>
          <strong>${doctor.name}</strong>
          <p class="meta">${doctor.specialty} - ${doctor.location}</p>
        </div>
        <span class="badge">${nextAvailability(doctor)}</span>
      </div>
      <p class="meta">${doctor.bio}</p>
      <button class="ghost doctor-card-action" data-action="select-doctor" data-id="${doctor.id}">Check availability</button>
    </article>
  `;
}

function renderBooking() {
  const doctor = findDoctor(selectedDoctorId) || doctors[0];
  if (!doctor) {
    screens.booking.innerHTML = `<p class="empty">No doctor selected.</p>`;
    return;
  }
  selectedDoctorId = doctor.id;
  screens.booking.innerHTML = bookingPanel(doctor);
  bindCommonActions(screens.booking);
}

function bookingPanel(doctor) {
  const dates = getBookableDates(doctor);
  if (!selectedDateIso || !dates.some((date) => date.iso === selectedDateIso)) {
    selectedDateIso = dates.find((date) => date.available)?.iso || dates[0]?.iso;
  }

  const selectedDate = dates.find((date) => date.iso === selectedDateIso);
  const slots = selectedDate?.available ? getSlotsForDate(doctor, selectedDateIso) : [];

  return `
    <section class="availability" aria-label="Book ${doctor.name}">
      <div class="page-head">
        <div>
          <h1 id="booking-title">Book ${doctor.name}</h1>
          <p>Pick an available day and time.</p>
        </div>
        <button class="ghost compact" data-nav="search">Back</button>
      </div>
      <div class="doctor-detail">
        <div class="row">
          <div>
            <h2>${doctor.name}</h2>
            <p class="meta">${doctor.specialty} - ${doctor.location}</p>
          </div>
          <button class="ghost" data-action="doctor-contact" data-id="${doctor.id}">Contact</button>
        </div>
        <p class="meta">${doctor.bio}</p>
      </div>

      <h2>Choose a day</h2>
      <div class="calendar-grid">
        ${dates.map((date) => `
          <button class="date-button ${date.iso === selectedDateIso ? "active" : ""} ${date.available ? "" : "inactive"}" data-action="select-date" data-date="${date.iso}" ${date.available ? "" : "disabled"}>
            ${date.label}<span>${date.day}</span>
          </button>`).join("")}
      </div>

      <h2>Choose a time</h2>
      <div class="slot-grid">
        ${slots.map((slot) => {
          const booked = isDoctorSlotBooked(doctor, selectedDateIso, slot) || isSlotTaken(doctor.id, selectedDateIso, slot);
          return `<button class="slot-button ${selectedSlot === slot ? "active" : ""} ${booked ? "booked" : ""}" data-action="select-slot" data-slot="${slot}" ${booked ? "disabled" : ""}>${slot}</button>`;
        }).join("") || `<p class="empty">This doctor does not work on the selected day.</p>`}
      </div>

      <button class="button" data-action="book" ${selectedSlot ? "" : "disabled"}>Confirm Appointment</button>
      <p class="small-note">Your booking waits for the doctor's approval.</p>
    </section>
  `;
}

function renderAppointments() {
  const filters = ["All", "Past", "Pending", "Upcoming", "Cancelled"];
  const appointments = state.appointments
    .slice()
    .sort((left, right) => `${left.date} ${left.time}`.localeCompare(`${right.date} ${right.time}`))
    .filter((appointment) => filterAppointment(appointment, appointmentFilter));

  screens.appointments.innerHTML = `
    <div class="page-head">
      <div>
        <h1 id="appointments-title">Appointments</h1>
        <p>Review bookings, check in, or cancel when allowed.</p>
      </div>
    </div>
    <div class="tabs" role="tablist">
      ${filters.map((filter) => `<button class="pill-tab ${filter === appointmentFilter ? "active" : ""}" data-action="filter-appointments" data-filter="${filter}">${filter}</button>`).join("")}
    </div>
    <div class="stack">
      ${appointments.map(appointmentCard).join("") || `<p class="empty">No appointments in this view.</p>`}
    </div>
  `;

  bindCommonActions(screens.appointments);
}

function appointmentCard(appointment) {
  const doctor = findDoctor(appointment.doctorId);
  const checkInDisabled = appointment.date !== toIsoDate(today) || appointment.status !== "confirmed";
  const cancelDisabled = !canCancel(appointment);

  return `
    <article class="appointment-card">
      <div class="row">
        <div>
          <strong>${doctor.name}</strong>
          <p class="meta">${doctor.specialty} - ${doctor.location}</p>
          <p class="meta">${formatDate(appointment.date)} at ${appointment.time}</p>
        </div>
        ${statusBadge(appointment)}
      </div>
      <div class="actions">
        <button class="button" data-action="checkin" data-id="${appointment.id}" ${checkInDisabled ? "disabled" : ""}>Check In</button>
        <button class="ghost" data-action="go-queue" data-id="${appointment.id}" ${appointment.queuePosition ? "" : "disabled"}>Queue</button>
        <button class="danger" data-action="cancel" data-id="${appointment.id}" ${cancelDisabled ? "disabled" : ""}>Cancel</button>
      </div>
      ${cancelDisabled && appointment.status !== "cancelled" ? `<p class="small-note">Cancel is locked inside 48 hours of the appointment.</p>` : ""}
    </article>
  `;
}

function renderQueue() {
  const appointment =
    state.appointments.find((item) => item.queuePosition && item.status === "confirmed") ||
    state.appointments.find((item) => item.date === toIsoDate(today) && item.status === "confirmed");

  screens.queue.innerHTML = `
    <div class="page-head">
      <div>
        <h1 id="queue-title">Queue</h1>
        <p>Follow your visit status after check-in.</p>
      </div>
    </div>
    ${
      appointment
        ? queueView(appointment)
        : `<p class="empty">No active queue yet. Check in from today's appointment when it is available.</p>`
    }
  `;

  bindCommonActions(screens.queue);
}

function queueView(appointment) {
  const doctor = findDoctor(appointment.doctorId);
  const position = appointment.queuePosition || 6;
  const places = Array.from({ length: 7 }, (_, index) => position - 3 + index).filter((place) => place > 0);
  const label = queueLabel(appointment);

  return `
    <article class="queue-card">
      <div class="row">
        <div>
          <strong>${doctor.name}</strong>
          <p class="meta">${doctor.specialty} - ${doctor.location}</p>
          <p class="meta">${formatDate(appointment.date)} at ${appointment.time}</p>
        </div>
        <button class="ghost" data-action="open-map" data-id="${doctor.id}">Map</button>
      </div>
      <div class="actions">
        <button class="ghost" data-action="doctor-contact" data-id="${doctor.id}">Contact</button>
        <button class="button" data-action="advance-status">${label}</button>
      </div>
      <p class="meta">Status: <strong>${label}</strong></p>
      <div class="queue-places">
        ${places.map((place) => `<div class="place ${place === position ? "you" : ""}">${place}</div>`).join("")}
      </div>
      <p class="small-note">Your place changes when the doctor updates patient status.</p>
    </article>
  `;
}

function renderProfile() {
  screens.profile.innerHTML = `
    <div class="page-head">
      <div>
        <h1 id="profile-title">Profile</h1>
        <p>Update personal information stored on this device.</p>
      </div>
    </div>
    <section class="profile-panel">
      <form class="profile-form" id="profile-form">
        <div class="field">
          <label for="profile-name">Name</label>
          <input id="profile-name" name="name" value="${escapeHtml(state.profile.name)}" />
        </div>
        <div class="field">
          <label for="profile-email">Email</label>
          <input id="profile-email" name="email" type="email" value="${escapeHtml(state.profile.email)}" />
        </div>
        <div class="field">
          <label for="profile-phone">Phone</label>
          <input id="profile-phone" name="phone" value="${escapeHtml(state.profile.phone)}" />
        </div>
        <div class="field">
          <label for="profile-extra">Other information</label>
          <textarea id="profile-extra" name="extra">${escapeHtml(state.profile.extra)}</textarea>
        </div>
        <button class="button" type="submit">Confirm</button>
      </form>
    </section>
    <div class="stack" style="margin-top: 12px">
      <button class="ghost" data-action="change-password">Change Password</button>
      <button class="danger" data-action="logout">Logout</button>
    </div>
  `;

  document.getElementById("profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    state.profile = {
      ...state.profile,
      name: form.get("name").trim(),
      email: form.get("email").trim(),
      phone: form.get("phone").trim(),
      extra: form.get("extra").trim(),
    };
    saveState();
    await saveProfileToSupabase();
    render();
    toast("Profile updated");
  });
  bindCommonActions(screens.profile);
}

function bindCommonActions(root) {
  root.querySelectorAll("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => navigate(button.dataset.nav));
  });

  root.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => handleAction(button));
  });
}

async function handleAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "select-doctor") {
    selectedDoctorId = id;
    selectedSlot = null;
    selectedDateIso = null;
    renderBooking();
    navigate("booking");
  }
  if (action === "select-date") {
    selectedDateIso = button.dataset.date;
    selectedSlot = null;
    renderBooking();
  }
  if (action === "select-slot") {
    selectedSlot = button.dataset.slot;
    renderBooking();
  }
  if (action === "book") await bookSelectedAppointment();
  if (action === "filter-appointments") {
    appointmentFilter = button.dataset.filter;
    renderAppointments();
  }
  if (action === "cancel") confirmCancel(id);
  if (action === "checkin") await checkIn(id);
  if (action === "go-queue") navigate("queue");
  if (action === "advance-status") await advanceQueueStatus();
  if (action === "doctor-contact") showDoctorContact(id);
  if (action === "open-map") toast("Map preview is a placeholder until maps are connected");
  if (action === "change-password") toast("Password change needs backend auth later");
  if (action === "logout") await logout();
  if (action === "contact-us") showModal("Contact us", `<p>Email: support@patientdz.com<br>Phone: +213 555 000 202</p>`, [["OK", "button", closeModal]]);
}

async function bookSelectedAppointment() {
  if (!requireSupabase()) return;
  const doctor = findDoctor(selectedDoctorId);
  let appointment = {
    id: crypto.randomUUID(),
    doctorId: doctor.id,
    date: selectedDateIso,
    time: selectedSlot,
    status: "pending",
    queuePosition: null,
    checkedIn: false,
  };

  const savedAppointment = await insertAppointmentToSupabase(appointment);
  if (!savedAppointment) return;
  appointment = savedAppointment;
  state.appointments.push(appointment);
  saveState();
  selectedSlot = null;
  render();
  showModal("Booking submitted", `<p>Your booking with ${doctor.name} on ${formatDate(appointment.date)} at ${appointment.time} is waiting doctor's approval.</p>`, [
    ["OK", "button", closeModal],
    ["Appointments", "ghost", () => {
      closeModal();
      navigate("appointments");
    }],
  ]);
}

function confirmCancel(id) {
  const appointment = findAppointment(id);
  const doctor = findDoctor(appointment.doctorId);
  showModal(
    "Cancel appointment?",
    `<p>${doctor.name}<br>${formatDate(appointment.date)} at ${appointment.time}<br>${doctor.location}</p>`,
    [
      ["No", "ghost", closeModal],
      ["Yes, cancel", "danger", () => cancelAppointment(id)],
    ],
  );
}

async function cancelAppointment(id) {
  const appointment = findAppointment(id);
  const doctor = findDoctor(appointment.doctorId);
  appointment.status = "cancelled";
  appointment.queuePosition = null;
  appointment.checkedIn = false;
  await updateAppointmentInSupabase(appointment);
  saveState();
  render();
  showModal(
    "Appointment canceled",
    `<p>Your appointment with ${doctor.name} on ${formatDate(appointment.date)} at ${appointment.time} was canceled.</p>`,
    [
      ["OK", "button", closeModal],
      ["Book another", "ghost", () => {
        closeModal();
        navigate("search");
      }],
    ],
  );
}

async function checkIn(id) {
  const appointment = findAppointment(id);
  if (!appointment || appointment.date !== toIsoDate(today) || appointment.status !== "confirmed") return;
  appointment.checkedIn = true;
  appointment.queuePosition = appointment.queuePosition || 6;
  appointment.queueStatus = "checked in";
  state.queueStatus = "checked in";
  await updateAppointmentInSupabase(appointment);
  saveState();
  render();
  navigate("queue");
  toast("Checked in for today's appointment");
}

async function advanceQueueStatus() {
  const flow = ["waiting", "checked in", "in consultation", "checked out"];
  const active = state.appointments.find((item) => item.queuePosition);
  const currentStatus = active?.queueStatus || state.queueStatus;
  const currentIndex = flow.indexOf(currentStatus);
  const nextStatus = flow[(currentIndex + 1) % flow.length];
  state.queueStatus = nextStatus;
  if (active) {
    active.queueStatus = nextStatus;
    if (nextStatus === "checked out") active.queuePosition = null;
    await updateAppointmentInSupabase(active);
  }
  saveState();
  render();
}

function showDoctorContact(id) {
  const doctor = findDoctor(id);
  showModal("Contact doctor", `<p>${doctor.name}<br>${doctor.contact}<br>${doctor.location}</p>`, [["OK", "button", closeModal]]);
}

function showModal(title, body, actions) {
  modalTitle.textContent = title;
  modalBody.innerHTML = body;
  modalActions.innerHTML = "";
  actions.forEach(([label, className, handler]) => {
    const button = document.createElement("button");
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", handler);
    modalActions.append(button);
  });
  modalBackdrop.hidden = false;
}

function closeModal() {
  modalBackdrop.hidden = true;
}

modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeModal();
});

function toast(message) {
  const toastElement = document.createElement("div");
  toastElement.className = "toast";
  toastElement.textContent = message;
  document.getElementById("toast-region").append(toastElement);
  setTimeout(() => toastElement.remove(), 2600);
}

function requireSupabase() {
  if (supabaseClient) return true;
  showModal(
    "Connect Supabase",
    `<p>Add your Supabase project URL and anon key in supabase-config.js, then refresh this page.</p>`,
    [["OK", "button", closeModal]],
  );
  return false;
}

async function logout() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  state = loadState();
  render();
  navigate("start");
  toast("Logged out");
}

function activeAppointments() {
  return state.appointments.filter((appointment) => appointment.status !== "cancelled");
}

function filterAppointment(appointment, filter) {
  const todayIso = toIsoDate(today);
  if (filter === "All") return true;
  if (filter === "Past") return appointment.date < todayIso && appointment.status !== "cancelled";
  if (filter === "Pending") return appointment.status === "pending";
  if (filter === "Upcoming") return appointment.date >= todayIso && appointment.status === "confirmed";
  if (filter === "Cancelled") return appointment.status === "cancelled";
  return true;
}

function canCancel(appointment) {
  if (appointment.status === "cancelled") return false;
  const appointmentDate = new Date(`${appointment.date}T${appointment.time}`);
  const hoursAway = (appointmentDate.getTime() - today.getTime()) / 36e5;
  return hoursAway > 48;
}

function getBookableDates(doctor) {
  return Array.from({ length: 10 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const available = doctor.days.includes(date.getDay());
    return {
      iso: toIsoDate(date),
      label: String(date.getDate()),
      day: date.toLocaleDateString("en", { weekday: "short" }),
      available,
    };
  });
}

function getSlotsForDate(doctor, isoDate) {
  if (!doctor.workingDays?.length) return doctor.slots || [];

  const dayOfWeek = new Date(`${isoDate}T12:00:00`).getDay();
  const workingDays = doctor.workingDays.filter((day) => day.dayOfWeek === dayOfWeek);
  return [...new Set(workingDays.flatMap((day) => day.slots))].sort();
}

function isDoctorSlotBooked(doctor, date, slot) {
  return Boolean(doctor.bookedByDate?.[`${date}-${slot}`] || doctor.booked?.includes(slot));
}

function nextAvailability(doctor) {
  const next = getBookableDates(doctor).find((date) => date.available);
  return next ? `${next.day} ${next.label}` : "Soon";
}

function isSlotTaken(doctorId, date, slot) {
  return state.appointments.some((appointment) => (
    appointment.doctorId === doctorId &&
    appointment.date === date &&
    appointment.time === slot &&
    appointment.status !== "cancelled"
  ));
}

function appointmentSummary(appointment) {
  const doctor = findDoctor(appointment.doctorId);
  return `
    <div>
      <strong>${doctor.name}</strong>
      <p class="meta">${doctor.specialty} - ${formatDate(appointment.date)} at ${appointment.time}</p>
      <p class="meta">${doctor.location}</p>
    </div>
  `;
}

function statusBadge(appointment) {
  const className = appointment.status === "pending" ? "pending" : appointment.status === "cancelled" ? "cancelled" : appointment.checkedIn ? "checked" : "";
  const label = appointment.status === "confirmed" && appointment.checkedIn ? "Checked in" : titleCase(appointment.status);
  return `<span class="badge ${className}">${label}</span>`;
}

function queueLabel(appointment) {
  return titleCase(appointment?.queueStatus || state.queueStatus);
}

function findDoctor(id) {
  return doctors.find((doctor) => doctor.id === id) || fallbackDoctors.find((doctor) => doctor.id === id) || {
    id,
    name: "Doctor",
    specialty: "Doctor",
    location: "Algeria",
    bio: "",
    days: [],
    slots: [],
    booked: [],
    contact: "Contact unavailable",
  };
}

function findAppointment(id) {
  return state.appointments.find((appointment) => appointment.id === id);
}

function toSupabaseStatus(status) {
  if (status === "cancelled") return "cancelled_by_patient";
  return status;
}

function fromSupabaseStatus(status) {
  if (status === "cancelled_by_patient" || status === "cancelled_by_doctor") return "cancelled";
  return status;
}

function toSupabaseQueueStatus(status) {
  return String(status || "not_checked_in").replaceAll(" ", "_");
}

function fromSupabaseQueueStatus(status) {
  return String(status || "not_checked_in").replaceAll("_", " ");
}

function firstName(name) {
  return name.trim().split(/\s+/)[0] || "patient";
}

function makePatientCode() {
  return `P-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function timeToMinutes(value) {
  const [hours, minutes] = String(value).slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  const hours = String(Math.floor(value / 60)).padStart(2, "0");
  const minutes = String(value % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatDate(iso) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function options(values, selected) {
  return values.map((value) => `<option value="${value}" ${value === selected ? "selected" : ""}>${value}</option>`).join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function iconSearch() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.3-4.3m1.3-5.2a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" /></svg>`;
}

function iconList() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>`;
}
