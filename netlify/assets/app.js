const STORAGE_KEY = "unitycare_static_db_v1";
const SESSION_KEY = "unitycare_static_session_v1";

const demoUsers = [
  {
    id: 1,
    username: "john.patient",
    password: "DemoPass123",
    role: "PATIENT",
    firstName: "John",
    lastName: "Doe",
    email: "john.patient@unitycare.test",
    bloodGroup: "O+",
  },
  {
    id: 2,
    username: "dr.sarah",
    password: "DemoPass123",
    role: "DOCTOR",
    firstName: "Sarah",
    lastName: "Johnson",
    email: "dr.sarah@unitycare.test",
    specialty: "Cardiology",
    licenseNumber: "UC-DOC-1001",
    experience: 12,
    location: "UnityCare Heart Clinic",
    availability: "Today, 3:00 PM",
  },
  {
    id: 3,
    username: "dr.chen",
    password: "DemoPass123",
    role: "DOCTOR",
    firstName: "Michael",
    lastName: "Chen",
    email: "dr.chen@unitycare.test",
    specialty: "Dermatology",
    licenseNumber: "UC-DOC-1002",
    experience: 8,
    location: "Northside Care Center",
    availability: "Tomorrow, 10:30 AM",
  },
  {
    id: 4,
    username: "unity-admin",
    password: "DemoPass123",
    role: "ADMIN",
    firstName: "UnityCare",
    lastName: "Admin",
    email: "admin@unitycare.test",
  },
];

const defaultDb = {
  users: demoUsers,
  appointments: [
    {
      id: 1,
      patientId: 1,
      doctorId: 2,
      scheduledFor: futureDate(1, 2),
      reason: "Demo consultation request",
      status: "REQUESTED",
      roomCode: "appointment-1",
      createdAt: new Date().toISOString(),
    },
  ],
  messages: [
    {
      id: 1,
      roomCode: "appointment-1",
      senderId: 1,
      message: "Hello doctor, I have shared my symptoms for the appointment.",
      createdAt: new Date().toISOString(),
    },
  ],
};

const app = document.getElementById("app");
const nav = document.getElementById("mainNav");
const channel = "BroadcastChannel" in window ? new BroadcastChannel("unitycare-demo") : null;

seed();
render();

window.addEventListener("hashchange", render);
window.addEventListener("storage", render);
if (channel) channel.addEventListener("message", render);

function futureDate(days, hours) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(date.getHours() + hours, 0, 0, 0);
  return date.toISOString();
}

function seed() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    saveDb(defaultDb, false);
  }
}

function getDb() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

function saveDb(db, notify = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  if (notify && channel) channel.postMessage({ type: "db-updated" });
}

function getSession() {
  return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
}

function setSession(userId) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function currentUser() {
  const session = getSession();
  if (!session) return null;
  return getDb().users.find((user) => user.id === session.userId) || null;
}

function fullName(user) {
  return `${user.firstName} ${user.lastName}`.trim();
}

function route() {
  return location.hash.replace("#", "") || "/";
}

function render() {
  const user = currentUser();
  renderNav(user);

  if (!user) {
    renderLogin();
    return;
  }

  const path = route();
  if (path.startsWith("/appointments")) renderAppointments(user);
  else if (path.startsWith("/telecon/")) renderTelecon(user, decodeURIComponent(path.replace("/telecon/", "")));
  else if (path.startsWith("/doctors")) renderDoctorDirectory(user);
  else if (path.startsWith("/admin")) renderAdmin(user);
  else renderDashboard(user);
}

function renderNav(user) {
  if (!user) {
    nav.innerHTML = "";
    return;
  }

  const adminLink = user.role === "ADMIN" ? `<a href="#/admin" ${active("/admin")}>Admin Monitor</a>` : "";
  nav.innerHTML = `
    <a href="#/" ${active("/")}>Dashboard</a>
    <a href="#/doctors" ${active("/doctors")}>Doctors</a>
    <a href="#/appointments" ${active("/appointments")}>Appointments</a>
    ${adminLink}
    <button id="logoutButton" type="button">Logout</button>
  `;
  document.getElementById("logoutButton").addEventListener("click", () => {
    clearSession();
    location.hash = "#/";
    render();
  });
}

function active(target) {
  const path = route();
  const isActive = target === "/" ? path === "/" : path.startsWith(target);
  return isActive ? `class="active"` : "";
}

function renderLogin() {
  const template = document.getElementById("loginTemplate");
  app.innerHTML = "";
  app.append(template.content.cloneNode(true));

  document.querySelectorAll("[data-demo-login]").forEach((button) => {
    button.addEventListener("click", () => {
      const role = button.dataset.demoLogin;
      const username = role === "patient" ? "john.patient" : role === "doctor" ? "dr.sarah" : "unity-admin";
      document.querySelector("[name='username']").value = username;
      document.querySelector("[name='password']").value = "DemoPass123";
    });
  });

  document.getElementById("loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const user = getDb().users.find((item) => item.username === data.get("username") && item.password === data.get("password"));
    if (!user) {
      document.getElementById("loginMessage").textContent = "Invalid username or password.";
      return;
    }
    setSession(user.id);
    location.hash = "#/";
    render();
  });
}

function renderDashboard(user) {
  if (user.role === "DOCTOR") return renderDoctorDashboard(user);
  if (user.role === "ADMIN") return renderAdmin(user);
  return renderPatientDashboard(user);
}

function renderPatientDashboard(user) {
  const db = getDb();
  const appointments = db.appointments.filter((appointment) => appointment.patientId === user.id);
  const upcoming = appointments.filter((appointment) => !["CANCELLED", "COMPLETED"].includes(appointment.status));
  const doctors = db.users.filter((item) => item.role === "DOCTOR");

  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Patient workspace</span>
        <h1>Welcome, ${fullName(user)}</h1>
        <p class="muted">Search doctors, request appointments, and join confirmed consultations.</p>
      </div>
      <a class="button primary" href="#/appointments">Book Appointment</a>
    </section>
    <section class="grid stats">
      ${statCard("Upcoming", upcoming.length)}
      ${statCard("Doctors", doctors.length)}
      ${statCard("Completed", appointments.filter((item) => item.status === "COMPLETED").length)}
      ${statCard("Messages", db.messages.filter((message) => appointments.some((item) => item.roomCode === message.roomCode)).length)}
    </section>
    <section class="grid two-col" style="margin-top:18px">
      <div class="panel">
        <h2>Doctor Discovery</h2>
        <p class="muted">Find a provider by name, specialty, or location.</p>
        <div class="search-row">
          <input id="doctorSearch" type="search" placeholder="Search cardiology, Sarah, clinic">
          <select id="specialtyFilter">
            <option value="">All specialties</option>
            ${[...new Set(doctors.map((doctor) => doctor.specialty))].map((item) => `<option>${item}</option>`).join("")}
          </select>
        </div>
        <div id="doctorCards" class="grid"></div>
      </div>
      <div class="panel">
        <h2>My Appointments</h2>
        <div class="list">${appointments.length ? appointments.map((item) => appointmentRow(item, user)).join("") : empty("No appointments yet.")}</div>
      </div>
    </section>
  `;
  wireDoctorSearch(doctors);
}

function renderDoctorDashboard(user) {
  const db = getDb();
  const appointments = db.appointments.filter((appointment) => appointment.doctorId === user.id);

  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Doctor workspace</span>
        <h1>Welcome, Dr. ${user.firstName}</h1>
        <p class="muted">Review requests, confirm appointments, and enter consultation rooms.</p>
      </div>
      <div class="toolbar">
        <input id="roomJump" placeholder="appointment-1">
        <button class="button primary" id="joinRoomButton">Join Room</button>
      </div>
    </section>
    <section class="grid stats">
      ${statCard("Requests", appointments.filter((item) => item.status === "REQUESTED").length)}
      ${statCard("Confirmed", appointments.filter((item) => item.status === "CONFIRMED").length)}
      ${statCard("Completed", appointments.filter((item) => item.status === "COMPLETED").length)}
      ${statCard("Patients", new Set(appointments.map((item) => item.patientId)).size)}
    </section>
    <section class="panel" style="margin-top:18px">
      <h2>Appointment Requests</h2>
      <div class="list">${appointments.length ? appointments.map((item) => doctorAppointmentRow(item)).join("") : empty("No requests yet.")}</div>
    </section>
  `;

  document.getElementById("joinRoomButton").addEventListener("click", () => {
    const room = document.getElementById("roomJump").value.trim() || "general";
    location.hash = `#/telecon/${encodeURIComponent(room)}`;
  });
  wireStatusButtons();
}

function renderAppointments(user) {
  const db = getDb();
  const doctors = db.users.filter((item) => item.role === "DOCTOR");
  const mine = db.appointments.filter((item) => item.patientId === user.id || item.doctorId === user.id);
  const params = new URLSearchParams(route().split("?")[1] || "");
  const selectedDoctor = params.get("doctor") || "";

  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Appointments</span>
        <h1>${user.role === "PATIENT" ? "Book Appointment" : "Appointment Board"}</h1>
        <p class="muted">Patient requests become visible immediately on the assigned doctor's dashboard.</p>
      </div>
    </section>
    <section class="grid two-col">
      <div class="panel">
        ${user.role === "PATIENT" ? bookForm(doctors, selectedDoctor) : `<h2>Doctor Actions</h2><p class="muted">Confirm or complete requests from your dashboard.</p>`}
      </div>
      <div class="panel">
        <h2>${user.role === "PATIENT" ? "My Appointments" : "Assigned Appointments"}</h2>
        <div class="list">${mine.length ? mine.map((item) => appointmentRow(item, user)).join("") : empty("No appointments yet.")}</div>
      </div>
    </section>
  `;

  if (user.role === "PATIENT") {
    document.getElementById("bookForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      createAppointment(user.id, Number(form.get("doctorId")), form.get("scheduledFor"), form.get("reason"));
      location.hash = "#/appointments";
      render();
    });
  }
}

function renderDoctorDirectory() {
  const doctors = getDb().users.filter((item) => item.role === "DOCTOR");
  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Discovery</span>
        <h1>Find Doctors</h1>
        <p class="muted">Search registered providers and start an appointment request.</p>
      </div>
    </section>
    <section class="panel">
      <div class="search-row">
        <input id="doctorSearch" type="search" placeholder="Search by name, specialty, or location">
        <select id="specialtyFilter">
          <option value="">All specialties</option>
          ${[...new Set(doctors.map((doctor) => doctor.specialty))].map((item) => `<option>${item}</option>`).join("")}
        </select>
      </div>
      <div id="doctorCards" class="grid"></div>
    </section>
  `;
  wireDoctorSearch(doctors);
}

function renderAdmin() {
  const db = getDb();
  const appointments = db.appointments;
  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Admin monitoring</span>
        <h1>UnityCare Operations</h1>
        <p class="muted">Monitor users, appointment status, and consultation rooms.</p>
      </div>
      <button class="button ghost" id="resetDemo">Reset Demo Data</button>
    </section>
    <section class="grid stats">
      ${statCard("Patients", db.users.filter((item) => item.role === "PATIENT").length)}
      ${statCard("Doctors", db.users.filter((item) => item.role === "DOCTOR").length)}
      ${statCard("Appointments", appointments.length)}
      ${statCard("Messages", db.messages.length)}
    </section>
    <section class="panel" style="margin-top:18px">
      <h2>Recent Appointments</h2>
      <table class="table">
        <thead><tr><th>Patient</th><th>Doctor</th><th>When</th><th>Status</th><th>Room</th></tr></thead>
        <tbody>${appointments.map((item) => {
          const patient = userById(item.patientId);
          const doctor = userById(item.doctorId);
          return `<tr><td>${fullName(patient)}</td><td>${fullName(doctor)}</td><td>${formatDate(item.scheduledFor)}</td><td>${statusBadge(item.status)}</td><td>${item.roomCode}</td></tr>`;
        }).join("")}</tbody>
      </table>
    </section>
  `;
  document.getElementById("resetDemo").addEventListener("click", () => {
    saveDb(defaultDb);
    render();
  });
}

function renderTelecon(user, roomCode) {
  const appointment = getDb().appointments.find((item) => item.roomCode === roomCode);
  const partner = appointment ? userById(user.role === "DOCTOR" ? appointment.patientId : appointment.doctorId) : null;
  const roomMessages = getDb().messages.filter((item) => item.roomCode === roomCode);

  app.innerHTML = `
    <section class="section-title">
      <div>
        <span class="eyebrow">Teleconsultation</span>
        <h1>${roomCode}</h1>
        <p class="muted">${partner ? `Connected with ${fullName(partner)}.` : "Open consultation room."} Chat syncs across tabs using browser storage.</p>
      </div>
      <a class="button ghost" href="#/">Back to Dashboard</a>
    </section>
    <section class="grid two-col">
      <div class="panel">
        <div class="video-grid">
          <div class="video-tile local">
            <div>
              <strong>${fullName(user)}</strong>
              <p>Local camera preview</p>
            </div>
          </div>
          <div class="video-tile remote">
            <div>
              <strong>${partner ? fullName(partner) : "Waiting room"}</strong>
              <p>Remote participant</p>
            </div>
          </div>
        </div>
        <p class="muted">This Netlify version provides the consultation UI and realtime chat simulation. Production video should connect to a WebRTC provider or serverless signaling endpoint.</p>
      </div>
      <div class="panel">
        <h2>Consultation Chat</h2>
        <div class="chat-box" id="chatBox">${roomMessages.map(chatLine).join("") || empty("No messages yet.")}</div>
        <form class="toolbar" id="chatForm" style="margin-top:12px">
          <input name="message" placeholder="Type a message" required>
          <button class="button primary" type="submit">Send</button>
        </form>
      </div>
    </section>
  `;

  const chatBox = document.getElementById("chatBox");
  chatBox.scrollTop = chatBox.scrollHeight;
  document.getElementById("chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const message = new FormData(event.currentTarget).get("message").trim();
    if (!message) return;
    const db = getDb();
    db.messages.push({
      id: nextId(db.messages),
      roomCode,
      senderId: user.id,
      message,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    event.currentTarget.reset();
    renderTelecon(user, roomCode);
  });
}

function statCard(label, value) {
  return `<div class="card"><div class="muted">${label}</div><div class="stat-value">${value}</div></div>`;
}

function bookForm(doctors, selectedDoctor) {
  return `
    <h2>Request Appointment</h2>
    <form class="book-form" id="bookForm">
      <label>Doctor
        <select name="doctorId" required>
          <option value="">Select a doctor</option>
          ${doctors.map((doctor) => `<option value="${doctor.id}" ${String(doctor.id) === selectedDoctor ? "selected" : ""}>${fullName(doctor)} - ${doctor.specialty}</option>`).join("")}
        </select>
      </label>
      <label>Date and time
        <input name="scheduledFor" type="datetime-local" required>
      </label>
      <label>Reason
        <textarea name="reason" placeholder="Describe symptoms or consultation goal"></textarea>
      </label>
      <button class="button primary" type="submit">Send Request</button>
    </form>
  `;
}

function createAppointment(patientId, doctorId, scheduledFor, reason) {
  const db = getDb();
  const id = nextId(db.appointments);
  db.appointments.push({
    id,
    patientId,
    doctorId,
    scheduledFor: new Date(scheduledFor).toISOString(),
    reason,
    status: "REQUESTED",
    roomCode: `appointment-${id}`,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
}

function wireDoctorSearch(doctors) {
  const input = document.getElementById("doctorSearch");
  const specialty = document.getElementById("specialtyFilter");
  const cards = document.getElementById("doctorCards");
  const update = () => {
    const query = input.value.trim().toLowerCase();
    const selected = specialty.value;
    const filtered = doctors.filter((doctor) => {
      const haystack = `${fullName(doctor)} ${doctor.specialty} ${doctor.location}`.toLowerCase();
      return (!query || haystack.includes(query)) && (!selected || doctor.specialty === selected);
    });
    cards.innerHTML = filtered.length ? filtered.map(doctorCard).join("") : empty("No doctors match your search.");
  };
  input.addEventListener("input", update);
  specialty.addEventListener("change", update);
  update();
}

function doctorCard(doctor) {
  return `
    <article class="card doctor-card">
      <div class="doctor-head">
        <span class="avatar">${doctor.firstName.charAt(0)}</span>
        <div>
          <strong>${fullName(doctor)}</strong>
          <div class="muted">${doctor.specialty} - ${doctor.experience} years</div>
          <div class="muted">${doctor.location}</div>
        </div>
      </div>
      <div class="actions">
        <span class="badge">${doctor.availability}</span>
        <a class="button secondary" href="#/appointments?doctor=${doctor.id}">Book</a>
      </div>
    </article>
  `;
}

function appointmentRow(appointment, viewer) {
  const isDoctor = viewer.role === "DOCTOR";
  const otherUser = userById(isDoctor ? appointment.patientId : appointment.doctorId);
  const join = appointment.status === "CONFIRMED"
    ? `<a class="button secondary" href="#/telecon/${encodeURIComponent(appointment.roomCode)}">Join</a>`
    : "";
  return `
    <article class="appointment-row">
      <div>
        <strong>${fullName(otherUser)}</strong>
        <div class="muted">${formatDate(appointment.scheduledFor)}</div>
        <div>${appointment.reason || "General consultation"}</div>
      </div>
      <div class="actions">
        ${statusBadge(appointment.status)}
        ${join}
      </div>
    </article>
  `;
}

function doctorAppointmentRow(appointment) {
  const patient = userById(appointment.patientId);
  const confirm = appointment.status === "REQUESTED"
    ? `<button class="button success" data-status="${appointment.id}:CONFIRMED">Confirm</button><button class="button danger" data-status="${appointment.id}:CANCELLED">Cancel</button>`
    : "";
  const complete = appointment.status === "CONFIRMED"
    ? `<a class="button secondary" href="#/telecon/${appointment.roomCode}">Join</a><button class="button success" data-status="${appointment.id}:COMPLETED">Complete</button>`
    : "";
  return `
    <article class="appointment-row">
      <div>
        <strong>${fullName(patient)}</strong>
        <div class="muted">${formatDate(appointment.scheduledFor)}</div>
        <div>${appointment.reason || "General consultation"}</div>
      </div>
      <div class="actions">
        ${statusBadge(appointment.status)}
        ${confirm}
        ${complete}
      </div>
    </article>
  `;
}

function wireStatusButtons() {
  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => {
      const [id, status] = button.dataset.status.split(":");
      const db = getDb();
      const appointment = db.appointments.find((item) => item.id === Number(id));
      appointment.status = status;
      saveDb(db);
      render();
    });
  });
}

function chatLine(message) {
  const sender = userById(message.senderId);
  return `<div class="chat-line"><strong>${sender.firstName}</strong><span>${message.message}</span></div>`;
}

function statusBadge(status) {
  return `<span class="badge ${status.toLowerCase()}">${status}</span>`;
}

function userById(id) {
  return getDb().users.find((user) => user.id === id);
}

function nextId(items) {
  return items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function empty(message) {
  return `<p class="muted">${message}</p>`;
}
