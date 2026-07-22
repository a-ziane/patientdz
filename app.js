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
let currentLanguage = localStorage.getItem("patientdz-language") || "fr";

const translations = {
  fr: {
    startEyebrow: "Depuis 2026",
    startTitle: "Des rendez-vous médicaux simplifiés.",
    startDescription: "Patient DZ aide les patients en Algérie à trouver des médecins, réserver des rendez-vous, s'enregistrer et suivre leur file d'attente depuis une application web mobile.",
    features: "Fonctionnalités",
    price: "500 DA / an",
    featureSearch: "Rechercher des médecins et dentistes par spécialité ou ville.",
    featureBook: "Réserver des créneaux disponibles sans appeler.",
    featureTrack: "Suivre les visites en attente, à venir, passées et annulées.",
    featureQueue: "S'enregistrer et suivre sa position dans la file.",
    createAccount: "Créer un compte",
    alreadyHaveAccount: "J'ai déjà un compte",
    contactUs: "Contactez-nous",
    signupTitle: "Créer un compte",
    signupDescription: "Commencez avec Patient DZ pour 500 DA par an.",
    fullName: "Nom complet",
    email: "Email",
    phone: "Téléphone",
    password: "Mot de passe",
    signIn: "S'inscrire",
    alreadyHaveAccountQuestion: "Vous avez déjà un compte ?",
    logIn: "Se connecter",
    loginTitle: "Connexion",
    loginDescription: "Bon retour sur Patient DZ.",
    forgotPassword: "Mot de passe oublié ?",
    dontHaveAccountQuestion: "Vous n'avez pas de compte ?",
    resetPassword: "Réinitialiser le mot de passe",
    resetDescription: "Entrez votre email pour recevoir un lien de réinitialisation.",
    sendResetLink: "Envoyer le lien",
    rememberedIt: "Vous vous en souvenez ?",
    patientDashboard: "Tableau de bord patient",
    welcome: "Bienvenue",
    home: "Accueil",
    homeDescription: "Gérez vos rendez-vous et suivez votre place dans la file.",
    todaysAppointment: "Rendez-vous d'aujourd'hui",
    noAppointmentToday: "Aucun rendez-vous aujourd'hui.",
    checkIn: "S'enregistrer",
    queue: "File",
    searchDoctors: "Rechercher des médecins",
    seeAppointments: "Voir les rendez-vous",
    upcomingOrPending: "à venir ou en attente",
    findDoctorsAlgeria: "Trouvez des médecins et dentistes partout en Algérie.",
    findDoctorsAcross: "Trouver des médecins en Algérie",
    searchPlaceholder: "Rechercher par médecin, spécialité, ville",
    all: "Tous",
    noDoctorsMatch: "Aucun médecin ne correspond à ces filtres.",
    noVerifiedDoctors: "L'annuaire est connecté à Supabase et attend des médecins vérifiés.",
    checkAvailability: "Voir les disponibilités",
    book: "Réserver",
    pickDayTime: "Choisissez un jour et une heure disponibles.",
    back: "Retour",
    contact: "Contact",
    chooseDay: "Choisir un jour",
    chooseTime: "Choisir une heure",
    doctorNotWorking: "Ce médecin ne travaille pas le jour sélectionné.",
    confirmAppointment: "Confirmer le rendez-vous",
    bookingApproval: "Votre réservation attend l'approbation du médecin.",
    appointments: "Rendez-vous",
    appointmentsDescription: "Consultez vos réservations, enregistrez-vous ou annulez quand c'est autorisé.",
    past: "Passés",
    pending: "En attente",
    upcoming: "À venir",
    cancelled: "Annulés",
    noAppointmentsView: "Aucun rendez-vous dans cette vue.",
    cancel: "Annuler",
    cancelLocked: "L'annulation est bloquée dans les 48 heures avant le rendez-vous.",
    queueDescription: "Suivez le statut de votre visite après l'enregistrement.",
    noActiveQueue: "Aucune file active. Enregistrez-vous depuis le rendez-vous d'aujourd'hui quand il est disponible.",
    map: "Carte",
    status: "Statut",
    queueNote: "Votre place change quand le médecin met à jour le statut des patients.",
    profile: "Profil",
    profileDescription: "Mettez à jour les informations personnelles stockées sur cet appareil.",
    language: "Langue",
    french: "Français",
    arabic: "Arabe",
    english: "Anglais",
    otherInfo: "Autres informations",
    confirm: "Confirmer",
    changePassword: "Changer le mot de passe",
    logout: "Déconnexion",
    selected: "Sélectionné",
    soon: "Bientôt",
    booked: "Réservation envoyée",
    profileUpdated: "Profil mis à jour",
    languageUpdated: "Langue mise à jour",
    loggedOut: "Déconnecté",
    checkedIn: "Enregistré",
    confirmed: "Confirmé",
    waiting: "En attente",
    inConsultation: "En consultation",
    checkedOut: "Sorti",
    notCheckedIn: "Non enregistré",
    at: "à",
    doctor: "Médecin",
    contactUnavailable: "Contact indisponible",
    setupSupabaseToast: "Ajoutez l'URL Supabase et la clé anon dans supabase-config.js",
    confirmEmailTitle: "Confirmez votre email",
    confirmEmailBody: "Nous avons envoyé un lien de confirmation à",
    ok: "OK",
    loggedIn: "Connecté",
    resetEmailSent: "Email de réinitialisation envoyé",
    noDoctorSelected: "Aucun médecin sélectionné.",
    mapPlaceholder: "La carte sera connectée plus tard.",
    passwordBackend: "Le changement de mot de passe nécessite l'authentification backend.",
    contactUsTitle: "Contactez-nous",
    connectSupabaseTitle: "Connecter Supabase",
    connectSupabaseBody: "Ajoutez l'URL du projet Supabase et la clé anon dans supabase-config.js, puis actualisez cette page.",
    cancelAppointmentTitle: "Annuler le rendez-vous ?",
    no: "Non",
    yesCancel: "Oui, annuler",
    appointmentCanceledTitle: "Rendez-vous annulé",
    bookAnother: "Réserver un autre",
    checkedInToday: "Enregistré pour le rendez-vous d'aujourd'hui",
    contactDoctorTitle: "Contacter le médecin",
    algeria: "Algérie",
  },
  ar: {
    startEyebrow: "منذ 2026",
    startTitle: "حجوزات طبية أسهل.",
    startDescription: "يساعد Patient DZ المرضى في الجزائر على إيجاد الأطباء وحجز المواعيد وتسجيل الحضور ومتابعة الدور من تطبيق ويب مناسب للهاتف.",
    features: "المزايا",
    price: "500 دج / سنة",
    featureSearch: "البحث عن الأطباء وأطباء الأسنان حسب التخصص أو المدينة.",
    featureBook: "حجز المواعيد المتاحة بدون اتصال.",
    featureTrack: "متابعة المواعيد المعلقة والقادمة والسابقة والملغاة.",
    featureQueue: "تسجيل الحضور ومتابعة مكانك في الدور.",
    createAccount: "إنشاء حساب",
    alreadyHaveAccount: "لدي حساب بالفعل",
    contactUs: "اتصل بنا",
    signupTitle: "إنشاء حساب",
    signupDescription: "ابدأ استخدام Patient DZ مقابل 500 دج سنويا.",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    password: "كلمة المرور",
    signIn: "تسجيل",
    alreadyHaveAccountQuestion: "لديك حساب بالفعل؟",
    logIn: "تسجيل الدخول",
    loginTitle: "تسجيل الدخول",
    loginDescription: "مرحبا بعودتك إلى Patient DZ.",
    forgotPassword: "نسيت كلمة المرور؟",
    dontHaveAccountQuestion: "ليس لديك حساب؟",
    resetPassword: "إعادة تعيين كلمة المرور",
    resetDescription: "أدخل بريدك الإلكتروني لإرسال رابط إعادة التعيين.",
    sendResetLink: "إرسال الرابط",
    rememberedIt: "تذكرتها؟",
    patientDashboard: "لوحة تحكم المريض",
    welcome: "مرحبا",
    home: "الرئيسية",
    homeDescription: "قم بإدارة مواعيدك ومتابعة مكانك في الدور.",
    todaysAppointment: "موعد اليوم",
    noAppointmentToday: "لا يوجد موعد اليوم.",
    checkIn: "تسجيل الحضور",
    queue: "الدور",
    searchDoctors: "البحث عن الأطباء",
    seeAppointments: "عرض المواعيد",
    upcomingOrPending: "قادمة أو معلقة",
    findDoctorsAlgeria: "ابحث عن الأطباء وأطباء الأسنان في كل الجزائر.",
    findDoctorsAcross: "ابحث عن أطباء في الجزائر",
    searchPlaceholder: "ابحث باسم الطبيب أو التخصص أو المدينة",
    all: "الكل",
    noDoctorsMatch: "لا يوجد أطباء مطابقون لهذه الفلاتر.",
    noVerifiedDoctors: "دليل الأطباء متصل بـ Supabase وينتظر أطباء موثقين.",
    checkAvailability: "عرض التوفر",
    book: "احجز",
    pickDayTime: "اختر يوما ووقتا متاحين.",
    back: "رجوع",
    contact: "اتصال",
    chooseDay: "اختر يوما",
    chooseTime: "اختر وقتا",
    doctorNotWorking: "هذا الطبيب لا يعمل في اليوم المختار.",
    confirmAppointment: "تأكيد الموعد",
    bookingApproval: "حجزك ينتظر موافقة الطبيب.",
    appointments: "المواعيد",
    appointmentsDescription: "راجع حجوزاتك أو سجل حضورك أو ألغ عند السماح.",
    past: "السابقة",
    pending: "معلقة",
    upcoming: "قادمة",
    cancelled: "ملغاة",
    noAppointmentsView: "لا توجد مواعيد في هذا العرض.",
    cancel: "إلغاء",
    cancelLocked: "الإلغاء غير مسموح خلال 48 ساعة قبل الموعد.",
    queueDescription: "تابع حالة زيارتك بعد تسجيل الحضور.",
    noActiveQueue: "لا يوجد دور نشط. سجل الحضور من موعد اليوم عندما يصبح متاحا.",
    map: "الخريطة",
    status: "الحالة",
    queueNote: "يتغير مكانك عندما يحدث الطبيب حالة المرضى.",
    profile: "الملف الشخصي",
    profileDescription: "حدّث المعلومات الشخصية المخزنة على هذا الجهاز.",
    language: "اللغة",
    french: "الفرنسية",
    arabic: "العربية",
    english: "الإنجليزية",
    otherInfo: "معلومات أخرى",
    confirm: "تأكيد",
    changePassword: "تغيير كلمة المرور",
    logout: "تسجيل الخروج",
    selected: "مختار",
    soon: "قريبا",
    booked: "تم إرسال الحجز",
    profileUpdated: "تم تحديث الملف الشخصي",
    languageUpdated: "تم تحديث اللغة",
    loggedOut: "تم تسجيل الخروج",
    checkedIn: "تم تسجيل الحضور",
    confirmed: "مؤكد",
    waiting: "في الانتظار",
    inConsultation: "في الاستشارة",
    checkedOut: "تم الخروج",
    notCheckedIn: "لم يسجل الحضور",
    at: "على الساعة",
    doctor: "طبيب",
    contactUnavailable: "الاتصال غير متاح",
    setupSupabaseToast: "أضف رابط Supabase ومفتاح anon في supabase-config.js",
    confirmEmailTitle: "أكد بريدك الإلكتروني",
    confirmEmailBody: "أرسلنا رابط تأكيد إلى",
    ok: "حسنا",
    loggedIn: "تم تسجيل الدخول",
    resetEmailSent: "تم إرسال بريد إعادة التعيين",
    noDoctorSelected: "لم يتم اختيار طبيب.",
    mapPlaceholder: "سيتم ربط الخريطة لاحقا.",
    passwordBackend: "تغيير كلمة المرور يحتاج مصادقة خلفية.",
    contactUsTitle: "اتصل بنا",
    connectSupabaseTitle: "ربط Supabase",
    connectSupabaseBody: "أضف رابط مشروع Supabase ومفتاح anon في supabase-config.js ثم حدّث الصفحة.",
    cancelAppointmentTitle: "إلغاء الموعد؟",
    no: "لا",
    yesCancel: "نعم، إلغاء",
    appointmentCanceledTitle: "تم إلغاء الموعد",
    bookAnother: "احجز موعدا آخر",
    checkedInToday: "تم تسجيل الحضور لموعد اليوم",
    contactDoctorTitle: "اتصل بالطبيب",
    algeria: "الجزائر",
  },
  en: {
    startEyebrow: "Since 2026",
    startTitle: "Healthcare bookings made simple.",
    startDescription: "Patient DZ helps patients in Algeria find doctors, book appointments, check in, and follow their queue from one mobile-first web app.",
    features: "Features",
    price: "500 DA / year",
    featureSearch: "Search doctors and dentists by specialty or city.",
    featureBook: "Book available appointment slots without calling.",
    featureTrack: "Track pending, upcoming, past, and canceled visits.",
    featureQueue: "Check in and follow your queue position.",
    createAccount: "Create Account",
    alreadyHaveAccount: "Already Have an Account",
    contactUs: "Contact Us",
    signupTitle: "Create account",
    signupDescription: "Start using Patient DZ for 500 DA a year.",
    fullName: "Full name",
    email: "Email",
    phone: "Phone",
    password: "Password",
    signIn: "Sign In",
    alreadyHaveAccountQuestion: "Already have an account?",
    logIn: "Log in",
    loginTitle: "Log in",
    loginDescription: "Welcome back to Patient DZ.",
    forgotPassword: "Forgot password?",
    dontHaveAccountQuestion: "Don't have an account?",
    resetPassword: "Reset password",
    resetDescription: "Enter your email to prepare a password reset flow.",
    sendResetLink: "Send Reset Link",
    rememberedIt: "Remembered it?",
    patientDashboard: "Patient Dashboard",
    welcome: "Welcome",
    home: "Home",
    homeDescription: "Manage appointments and follow your place in the queue.",
    todaysAppointment: "Today's Appointment",
    noAppointmentToday: "No appointment today.",
    checkIn: "Check In",
    queue: "Queue",
    searchDoctors: "Search doctors",
    seeAppointments: "See appointments",
    upcomingOrPending: "upcoming or pending",
    findDoctorsAlgeria: "Find doctors and dentists all around Algeria.",
    findDoctorsAcross: "Find doctors across Algeria",
    searchPlaceholder: "Search by doctor, specialty, city",
    all: "All",
    noDoctorsMatch: "No doctors match these filters.",
    noVerifiedDoctors: "Doctor directory is connected to Supabase and waiting for verified doctors.",
    checkAvailability: "Check availability",
    book: "Book",
    pickDayTime: "Pick an available day and time.",
    back: "Back",
    contact: "Contact",
    chooseDay: "Choose a day",
    chooseTime: "Choose a time",
    doctorNotWorking: "This doctor does not work on the selected day.",
    confirmAppointment: "Confirm Appointment",
    bookingApproval: "Your booking waits for the doctor's approval.",
    appointments: "Appointments",
    appointmentsDescription: "Review bookings, check in, or cancel when allowed.",
    past: "Past",
    pending: "Pending",
    upcoming: "Upcoming",
    cancelled: "Cancelled",
    noAppointmentsView: "No appointments in this view.",
    cancel: "Cancel",
    cancelLocked: "Cancel is locked inside 48 hours of the appointment.",
    queueDescription: "Follow your visit status after check-in.",
    noActiveQueue: "No active queue yet. Check in from today's appointment when it is available.",
    map: "Map",
    status: "Status",
    queueNote: "Your place changes when the doctor updates patient status.",
    profile: "Profile",
    profileDescription: "Update personal information stored on this device.",
    language: "Language",
    french: "French",
    arabic: "Arabic",
    english: "English",
    otherInfo: "Other information",
    confirm: "Confirm",
    changePassword: "Change Password",
    logout: "Logout",
    selected: "Selected",
    soon: "Soon",
    booked: "Booking submitted",
    profileUpdated: "Profile updated",
    languageUpdated: "Language updated",
    loggedOut: "Logged out",
    checkedIn: "Checked in",
    confirmed: "Confirmed",
    waiting: "Waiting",
    inConsultation: "In consultation",
    checkedOut: "Checked out",
    notCheckedIn: "Not checked in",
    at: "at",
    doctor: "Doctor",
    contactUnavailable: "Contact unavailable",
    setupSupabaseToast: "Add Supabase URL and anon key in supabase-config.js",
    confirmEmailTitle: "Confirm your email",
    confirmEmailBody: "We sent a confirmation link to",
    ok: "OK",
    loggedIn: "Logged in",
    resetEmailSent: "Password reset email sent",
    noDoctorSelected: "No doctor selected.",
    mapPlaceholder: "Map preview is a placeholder until maps are connected.",
    passwordBackend: "Password change needs backend auth later.",
    contactUsTitle: "Contact us",
    connectSupabaseTitle: "Connect Supabase",
    connectSupabaseBody: "Add your Supabase project URL and anon key in supabase-config.js, then refresh this page.",
    cancelAppointmentTitle: "Cancel appointment?",
    no: "No",
    yesCancel: "Yes, cancel",
    appointmentCanceledTitle: "Appointment canceled",
    bookAnother: "Book another",
    checkedInToday: "Checked in for today's appointment",
    contactDoctorTitle: "Contact doctor",
    algeria: "Algeria",
  },
};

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
    toast(t("setupSupabaseToast"));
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
    name: profile.full_name || t("doctor"),
    specialty: doctor.specialty || t("doctor"),
    location: clinic.city || clinic.wilaya || t("algeria"),
    bio: doctor.bio || t("doctor"),
    days,
    slots,
    workingDays: workingDays.map((day) => ({
      dayOfWeek: day.day_of_week,
      slots: makeSlotsFromWorkingDay(day),
    })),
    booked: [],
    contact: clinic.phone || profile.phone || profile.email || t("contactUnavailable"),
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
  applyLanguage();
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

function t(key) {
  return translations[currentLanguage]?.[key] || translations.fr[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
  const navLabels = {
    home: t("home"),
    search: t("searchDoctors"),
    appointments: t("appointments"),
    queue: t("queue"),
    profile: t("profile"),
  };
  document.querySelectorAll(".tab").forEach((button) => {
    const label = button.querySelector("span");
    if (label) label.textContent = navLabels[button.dataset.target] || label.textContent;
    button.setAttribute("aria-label", navLabels[button.dataset.target] || label?.textContent || "");
  });
}

function setLanguage(language) {
  currentLanguage = language;
  localStorage.setItem("patientdz-language", language);
  render();
  navigate(currentScreen);
  toast(t("languageUpdated"));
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
        <p class="eyebrow">${t("startEyebrow")}</p>
        <h1 id="start-title">${t("startTitle")}</h1>
        <p>${t("startDescription")}</p>
      </section>

      <section class="feature-panel" aria-label="Features and price">
        <div class="row">
          <h2>${t("features")}</h2>
          <span class="price">${t("price")}</span>
        </div>
        <ul class="feature-list">
          <li>${t("featureSearch")}</li>
          <li>${t("featureBook")}</li>
          <li>${t("featureTrack")}</li>
          <li>${t("featureQueue")}</li>
        </ul>
      </section>

      <div class="auth-actions">
        <button class="button" data-nav="signup">${t("createAccount")}</button>
        <button class="ghost" data-nav="login">${t("alreadyHaveAccount")}</button>
      </div>

      <button class="link-button contact-link" data-action="contact-us">${t("contactUs")}</button>
    </div>
  `;

  bindCommonActions(screens.start);
}

function renderSignup() {
  screens.signup.innerHTML = `
    <div class="auth-page">
      <section class="auth-card">
        <img class="auth-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <h1 id="signup-title">${t("signupTitle")}</h1>
        <p class="meta">${t("signupDescription")}</p>
        <form class="auth-form" data-auth-form="signup">
          <div class="field">
            <label for="signup-name">${t("fullName")}</label>
            <input id="signup-name" name="name" autocomplete="name" required />
          </div>
          <div class="field">
            <label for="signup-email">${t("email")}</label>
            <input id="signup-email" name="email" type="email" autocomplete="email" required />
          </div>
          <div class="field">
            <label for="signup-phone">${t("phone")}</label>
            <input id="signup-phone" name="phone" autocomplete="tel" required />
          </div>
          <div class="field">
            <label for="signup-password">${t("password")}</label>
            <input id="signup-password" name="password" type="password" autocomplete="new-password" required />
          </div>
          <button class="button" type="submit">${t("signIn")}</button>
        </form>
        <p class="auth-switch">${t("alreadyHaveAccountQuestion")} <button class="link-button" data-nav="login">${t("logIn")}</button></p>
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
      t("confirmEmailTitle"),
      `<p>${t("confirmEmailBody")} ${escapeHtml(email)}.</p>`,
      [[t("logIn"), "button", () => {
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
        <h1 id="login-title">${t("loginTitle")}</h1>
        <p class="meta">${t("loginDescription")}</p>
        <form class="auth-form" data-auth-form="login">
          <div class="field">
            <label for="login-email">${t("email")}</label>
            <input id="login-email" name="email" type="email" autocomplete="email" required />
          </div>
          <div class="field">
            <label for="login-password">${t("password")}</label>
            <input id="login-password" name="password" type="password" autocomplete="current-password" required />
          </div>
          <button class="button" type="submit">${t("logIn")}</button>
        </form>
        <button class="link-button" data-nav="forgot">${t("forgotPassword")}</button>
        <p class="auth-switch">${t("dontHaveAccountQuestion")} <button class="link-button" data-nav="signup">${t("createAccount")}</button></p>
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
    toast(t("loggedIn"));
  });
  bindCommonActions(screens.login);
}

function renderForgot() {
  screens.forgot.innerHTML = `
    <div class="auth-page">
      <section class="auth-card">
        <img class="auth-logo" src="assets/logo-mark.png" alt="Patient DZ" />
        <h1 id="forgot-title">${t("resetPassword")}</h1>
        <p class="meta">${t("resetDescription")}</p>
        <form class="auth-form" data-auth-form="forgot">
          <div class="field">
            <label for="forgot-email">${t("email")}</label>
            <input id="forgot-email" name="email" type="email" autocomplete="email" required />
          </div>
          <button class="button" type="submit">${t("sendResetLink")}</button>
        </form>
        <p class="auth-switch">${t("rememberedIt")} <button class="link-button" data-nav="login">${t("logIn")}</button></p>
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

    toast(t("resetEmailSent"));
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
          <p class="eyebrow">${t("patientDashboard")}</p>
          <h1 id="home-title">${t("welcome")}, ${escapeHtml(firstName(state.profile.name))}</h1>
          <p>${t("homeDescription")}</p>
        </div>
      </div>

      <section class="summary-panel" aria-label="Today's appointment">
        <div class="row">
          <h2>${t("todaysAppointment")}</h2>
          ${todayAppointment ? statusBadge(todayAppointment) : ""}
        </div>
        ${todayAppointment ? appointmentSummary(todayAppointment) : `<p class="empty">${t("noAppointmentToday")}</p>`}
        ${
          todayAppointment
            ? `<div class="actions">
                <button class="button" data-action="checkin" data-id="${todayAppointment.id}">${t("checkIn")}</button>
                <button class="ghost" data-nav="queue">${t("queue")}</button>
              </div>`
            : `<button class="button" data-nav="search">${t("searchDoctors")}</button>`
        }
      </section>

      <div class="quick-grid">
        <button class="quick-card" data-nav="appointments">
          ${iconList()}
          <strong>${t("seeAppointments")}</strong>
          <span class="meta">${upcoming.length} ${t("upcomingOrPending")}</span>
        </button>
        <button class="quick-card" data-nav="search">
          ${iconSearch()}
          <strong>${t("searchDoctors")}</strong>
          <span class="meta">${t("findDoctorsAcross")}</span>
        </button>
      </div>
    </div>
  `;

  bindCommonActions(screens.home);
}

function renderSearch() {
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
        <h1 id="search-title">${t("searchDoctors")}</h1>
        <p>${t("findDoctorsAlgeria")}</p>
      </div>
    </div>
    <div class="filters">
      <label class="search-field">
        ${iconSearch()}
        <input id="doctor-search" value="${escapeHtml(searchQuery)}" placeholder="${t("searchPlaceholder")}" />
      </label>
      <div class="filter-row">
        <select id="specialty-filter" aria-label="Specialty" ${doctors.length ? "" : "disabled"}>${options(specialties, selectedSpecialty)}</select>
        <select id="location-filter" aria-label="Location" ${doctors.length ? "" : "disabled"}>${options(locations, selectedLocation)}</select>
      </div>
    </div>
    <div class="result-grid">
      ${filteredDoctors.map(doctorCard).join("") || `<p class="empty">${doctors.length ? t("noDoctorsMatch") : t("noVerifiedDoctors")}</p>`}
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
      <button class="ghost doctor-card-action" data-action="select-doctor" data-id="${doctor.id}">${t("checkAvailability")}</button>
    </article>
  `;
}

function renderBooking() {
  const doctor = findDoctor(selectedDoctorId) || doctors[0];
  if (!doctor) {
    screens.booking.innerHTML = `<p class="empty">${t("noDoctorSelected")}</p>`;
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
          <h1 id="booking-title">${t("book")} ${doctor.name}</h1>
          <p>${t("pickDayTime")}</p>
        </div>
        <button class="ghost compact" data-nav="search">${t("back")}</button>
      </div>
      <div class="doctor-detail">
        <div class="row">
          <div>
            <h2>${doctor.name}</h2>
            <p class="meta">${doctor.specialty} - ${doctor.location}</p>
          </div>
          <button class="ghost" data-action="doctor-contact" data-id="${doctor.id}">${t("contact")}</button>
        </div>
        <p class="meta">${doctor.bio}</p>
      </div>

      <h2>${t("chooseDay")}</h2>
      <div class="calendar-grid">
        ${dates.map((date) => `
          <button class="date-button ${date.iso === selectedDateIso ? "active" : ""} ${date.available ? "" : "inactive"}" data-action="select-date" data-date="${date.iso}" ${date.available ? "" : "disabled"}>
            ${date.label}<span>${date.day}</span>
          </button>`).join("")}
      </div>

      <h2>${t("chooseTime")}</h2>
      <div class="slot-grid">
        ${slots.map((slot) => {
          const booked = isDoctorSlotBooked(doctor, selectedDateIso, slot) || isSlotTaken(doctor.id, selectedDateIso, slot);
          return `<button class="slot-button ${selectedSlot === slot ? "active" : ""} ${booked ? "booked" : ""}" data-action="select-slot" data-slot="${slot}" ${booked ? "disabled" : ""}>${slot}</button>`;
        }).join("") || `<p class="empty">${t("doctorNotWorking")}</p>`}
      </div>

      <button class="button" data-action="book" ${selectedSlot ? "" : "disabled"}>${t("confirmAppointment")}</button>
      <p class="small-note">${t("bookingApproval")}</p>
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
        <h1 id="appointments-title">${t("appointments")}</h1>
        <p>${t("appointmentsDescription")}</p>
      </div>
    </div>
    <div class="tabs" role="tablist">
      ${filters.map((filter) => `<button class="pill-tab ${filter === appointmentFilter ? "active" : ""}" data-action="filter-appointments" data-filter="${filter}">${filterLabel(filter)}</button>`).join("")}
    </div>
    <div class="stack">
      ${appointments.map(appointmentCard).join("") || `<p class="empty">${t("noAppointmentsView")}</p>`}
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
          <p class="meta">${formatDate(appointment.date)} ${t("at")} ${appointment.time}</p>
        </div>
        ${statusBadge(appointment)}
      </div>
      <div class="actions">
        <button class="button" data-action="checkin" data-id="${appointment.id}" ${checkInDisabled ? "disabled" : ""}>${t("checkIn")}</button>
        <button class="ghost" data-action="go-queue" data-id="${appointment.id}" ${appointment.queuePosition ? "" : "disabled"}>${t("queue")}</button>
        <button class="danger" data-action="cancel" data-id="${appointment.id}" ${cancelDisabled ? "disabled" : ""}>${t("cancel")}</button>
      </div>
      ${cancelDisabled && appointment.status !== "cancelled" ? `<p class="small-note">${t("cancelLocked")}</p>` : ""}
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
        <h1 id="queue-title">${t("queue")}</h1>
        <p>${t("queueDescription")}</p>
      </div>
    </div>
    ${
      appointment
        ? queueView(appointment)
        : `<p class="empty">${t("noActiveQueue")}</p>`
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
          <p class="meta">${formatDate(appointment.date)} ${t("at")} ${appointment.time}</p>
        </div>
        <button class="ghost" data-action="open-map" data-id="${doctor.id}">${t("map")}</button>
      </div>
      <div class="actions">
        <button class="ghost" data-action="doctor-contact" data-id="${doctor.id}">${t("contact")}</button>
        <button class="button" data-action="advance-status">${label}</button>
      </div>
      <p class="meta">${t("status")}: <strong>${label}</strong></p>
      <div class="queue-places">
        ${places.map((place) => `<div class="place ${place === position ? "you" : ""}">${place}</div>`).join("")}
      </div>
      <p class="small-note">${t("queueNote")}</p>
    </article>
  `;
}

function renderProfile() {
  screens.profile.innerHTML = `
    <div class="page-head">
      <div>
        <h1 id="profile-title">${t("profile")}</h1>
        <p>${t("profileDescription")}</p>
      </div>
    </div>
    <section class="profile-panel language-panel">
      <div class="row">
        <div>
          <h2>${t("language")}</h2>
          <p class="meta">${t(languageKey(currentLanguage))}</p>
        </div>
      </div>
      <div class="language-options" role="group" aria-label="${t("language")}">
        <button class="ghost ${currentLanguage === "fr" ? "active-option" : ""}" data-action="set-language" data-language="fr">${t("french")}</button>
        <button class="ghost ${currentLanguage === "ar" ? "active-option" : ""}" data-action="set-language" data-language="ar">${t("arabic")}</button>
        <button class="ghost ${currentLanguage === "en" ? "active-option" : ""}" data-action="set-language" data-language="en">${t("english")}</button>
      </div>
    </section>
    <section class="profile-panel">
      <form class="profile-form" id="profile-form">
        <div class="field">
          <label for="profile-name">${t("fullName")}</label>
          <input id="profile-name" name="name" value="${escapeHtml(state.profile.name)}" />
        </div>
        <div class="field">
          <label for="profile-email">${t("email")}</label>
          <input id="profile-email" name="email" type="email" value="${escapeHtml(state.profile.email)}" />
        </div>
        <div class="field">
          <label for="profile-phone">${t("phone")}</label>
          <input id="profile-phone" name="phone" value="${escapeHtml(state.profile.phone)}" />
        </div>
        <div class="field">
          <label for="profile-extra">${t("otherInfo")}</label>
          <textarea id="profile-extra" name="extra">${escapeHtml(state.profile.extra)}</textarea>
        </div>
        <button class="button" type="submit">${t("confirm")}</button>
      </form>
    </section>
    <div class="stack" style="margin-top: 12px">
      <button class="ghost" data-action="change-password">${t("changePassword")}</button>
      <button class="danger" data-action="logout">${t("logout")}</button>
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
    toast(t("profileUpdated"));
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
  if (action === "open-map") toast(t("mapPlaceholder"));
  if (action === "change-password") toast(t("passwordBackend"));
  if (action === "logout") await logout();
  if (action === "contact-us") showModal(t("contactUsTitle"), `<p>Email: support@patientdz.com<br>${t("phone")}: +213 555 000 202</p>`, [[t("ok"), "button", closeModal]]);
  if (action === "set-language") setLanguage(button.dataset.language);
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
  showModal(t("booked"), `<p>${t("bookingApproval")}<br>${doctor.name}<br>${formatDate(appointment.date)} ${t("at")} ${appointment.time}</p>`, [
    ["OK", "button", closeModal],
    [t("appointments"), "ghost", () => {
      closeModal();
      navigate("appointments");
    }],
  ]);
}

function confirmCancel(id) {
  const appointment = findAppointment(id);
  const doctor = findDoctor(appointment.doctorId);
  showModal(
    t("cancelAppointmentTitle"),
    `<p>${doctor.name}<br>${formatDate(appointment.date)} ${t("at")} ${appointment.time}<br>${doctor.location}</p>`,
    [
      [t("no"), "ghost", closeModal],
      [t("yesCancel"), "danger", () => cancelAppointment(id)],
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
    t("appointmentCanceledTitle"),
    `<p>${doctor.name}<br>${formatDate(appointment.date)} ${t("at")} ${appointment.time}</p>`,
    [
      [t("ok"), "button", closeModal],
      [t("bookAnother"), "ghost", () => {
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
  toast(t("checkedInToday"));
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
  showModal(t("contactDoctorTitle"), `<p>${doctor.name}<br>${doctor.contact}<br>${doctor.location}</p>`, [[t("ok"), "button", closeModal]]);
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
    t("connectSupabaseTitle"),
    `<p>${t("connectSupabaseBody")}</p>`,
    [[t("ok"), "button", closeModal]],
  );
  return false;
}

async function logout() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  state = loadState();
  render();
  navigate("start");
  toast(t("loggedOut"));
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
      day: date.toLocaleDateString(currentLanguage === "ar" ? "ar-DZ" : currentLanguage === "fr" ? "fr-DZ" : "en", { weekday: "short" }),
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
  return next ? `${next.day} ${next.label}` : t("soon");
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
      <p class="meta">${doctor.specialty} - ${formatDate(appointment.date)} ${t("at")} ${appointment.time}</p>
      <p class="meta">${doctor.location}</p>
    </div>
  `;
}

function statusBadge(appointment) {
  const className = appointment.status === "pending" ? "pending" : appointment.status === "cancelled" ? "cancelled" : appointment.checkedIn ? "checked" : "";
  const label = appointment.status === "confirmed" && appointment.checkedIn ? t("checkedIn") : statusLabel(appointment.status);
  return `<span class="badge ${className}">${label}</span>`;
}

function statusLabel(status) {
  const labels = {
    pending: t("pending"),
    confirmed: t("confirmed"),
    cancelled: t("cancelled"),
  };
  return labels[status] || titleCase(status);
}

function queueStatusLabel(status) {
  const labels = {
    waiting: t("waiting"),
    "checked in": t("checkedIn"),
    "in consultation": t("inConsultation"),
    "checked out": t("checkedOut"),
    "not checked in": t("notCheckedIn"),
  };
  return labels[status] || titleCase(status);
}

function filterLabel(filter) {
  const labels = {
    All: t("all"),
    Past: t("past"),
    Pending: t("pending"),
    Upcoming: t("upcoming"),
    Cancelled: t("cancelled"),
  };
  return labels[filter] || filter;
}

function languageKey(language) {
  return { fr: "french", ar: "arabic", en: "english" }[language] || "french";
}

function queueLabel(appointment) {
  return queueStatusLabel(appointment?.queueStatus || state.queueStatus);
}

function findDoctor(id) {
  return doctors.find((doctor) => doctor.id === id) || fallbackDoctors.find((doctor) => doctor.id === id) || {
    id,
    name: t("doctor"),
    specialty: t("doctor"),
    location: t("algeria"),
    bio: "",
    days: [],
    slots: [],
    booked: [],
    contact: t("contactUnavailable"),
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
  const locale = currentLanguage === "ar" ? "ar-DZ" : currentLanguage === "fr" ? "fr-DZ" : "en";
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function options(values, selected) {
  return values.map((value) => `<option value="${value}" ${value === selected ? "selected" : ""}>${value === "All" ? t("all") : value}</option>`).join("");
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
