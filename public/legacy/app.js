import { getData, saveData, resetData, makeReference } from "./storage.js";
import { roleLandingPage, roleLoginPage, staffAccountPage, visitorLanding, registrationPage, eventRegistrationPage, eventConfirmationPage, eventAttendeePage, existingPassPage, noSavedPassPage, passPage } from "./visitor.js";
import { renderQr } from "./qr.js";
import { securityDashboard, securityEventsPage, securityEventPage, verificationPage, visitorVerificationPage, vehicleVerificationPage, destinationConfirmationPage, checkoutPage, visitorMonitoringPage, vehicleMonitoringPage } from "./security.js";
import { destinationDashboard, destinationScanPage, destinationVisitorsPage, destinationVisitorPage, destinationConfirmationPage as officeConfirmationPage } from "./destination.js";
import { adminDashboard, visitorManagement, vehicleManagement, recordsPage as adminRecordsPage, recordDetailPage, personnelPage, officesPage, reportsPage, settingsPage } from "./admin.js";

let data = getData();
let currentRole = sessionStorage.getItem("unc-active-role") || "";
const app = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
let passQrScanner = null;
let securityQrScanner = null;
let destinationQrScanner = null;

const roleConfig = {
  security: { name: "Security Personnel", user: "Roberto Dela Cruz", initial: "RD", nav: [["/security","layout-dashboard","Dashboard"],["/security/verify","scan-line","Scan & Verify"],["/security/events","ticket-check","Event Check-In"],["/security/visitors","users","Visitor Monitoring"],["/security/vehicles","car-front","Vehicle Monitoring"],["/security/checkout","log-out","Check-Out"]] },
  destination: { name: "Destination Office", user: "Elena M. Ramos", initial: "ER", nav: [["/destination","layout-dashboard","Dashboard"],["/destination/scan","scan-line","Scan QR"],["/destination/visitors","users","Office Visitors"]] },
  admin: { name: "Head of Security / Admin", user: "Amelia Flores", initial: "AF", nav: [["/admin","layout-dashboard","Dashboard"],["/admin/visitors","users","Visitors"],["/admin/vehicles","car-front","Vehicles"],["/admin/records","clipboard-list","Access Records"],["/admin/events","ticket-check","Events & Attendees"],["/admin/reports","chart-no-axes-combined","Reports"],["/admin/settings","settings","Settings"]] }
};

const frontendCredentials = {
  security: { username: "security@unc", password: "security123" },
  destination: { username: "office@unc", password: "office123" },
  admin: { username: "admin@unc", password: "admin123" }
};

const STAFF_ACCOUNTS_KEY = "unc-staff-accounts-v1";

function getStaffAccounts() {
  try {
    return JSON.parse(localStorage.getItem(STAFF_ACCOUNTS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveStaffAccounts(accounts) {
  localStorage.setItem(STAFF_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function initialsFor(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function closeNavigation() {
  document.body.classList.remove("nav-open");
  const button = document.querySelector('[data-action="toggle-nav"]');
  if (button) {
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open menu");
  }
}

function closeNotifications() {
  const panel = document.getElementById("notification-panel");
  const button = document.querySelector('[data-action="toggle-notifications"]');
  if (panel) panel.hidden = true;
  if (button) button.setAttribute("aria-expanded", "false");
}

function iconRefresh() {
  if (window.lucide) window.lucide.createIcons();
}

async function requestJson(url, options) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) }
  });
  const result = await response.json().catch(() => ({ ok: false, error: "The server returned an invalid response." }));
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

async function loadSharedEvents() {
  const result = await requestJson("/api/unc/events");
  data.events = result.events || [];
}

async function loadPublicEvent(eventId) {
  try {
    const result = await requestJson(`/api/unc/events/${encodeURIComponent(eventId)}`);
    data.events = data.events.filter(item => item.id !== eventId);
    data.events.push(result.event);
    return result.event;
  } catch {
    data.events = data.events.filter(item => item.id !== eventId);
    return null;
  }
}

async function route() {
  stopPassScanner();
  stopSecurityScanner();
  stopDestinationScanner();
  const pageParams = new URLSearchParams(location.search);
  const publicEventId = pageParams.get("eventCheckIn");
  if (publicEventId) {
    await loadPublicEvent(publicEventId);
    renderPublic(eventAttendeePage(data, publicEventId, pageParams.get("registered") === "1"));
    return;
  }
  const hash = location.hash.slice(1) || "/";
  const [path, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  if (["/security/events", "/security/event", "/admin/events", "/admin/event"].includes(path)) {
    try {
      await loadSharedEvents();
    } catch {
      toast("Shared event records are temporarily unavailable.");
    }
  }
  closeNavigation();
  closeNotifications();
  if (path === "/") return renderPublic(roleLandingPage());
  if (path.startsWith("/login/")) {
    const loginRole = path.split("/")[2];
    return renderPublic(roleLoginPage(loginRole, params.get("error") === "1", params.get("created") === "1"));
  }
  if (path.startsWith("/create-account/")) return renderPublic(staffAccountPage(path.split("/")[2]));
  if (path === "/visitor") return renderPublic(visitorLanding());
  if (path === "/register") return renderPublic(registrationPage(data));
  if (path === "/event-register") return renderPublic(eventRegistrationPage(data));
  if (path.startsWith("/event-confirmation/")) return renderPublic(eventConfirmationPage(data, decodeURIComponent(path.split("/").pop())));
  if (path.startsWith("/event-checkin/")) return renderPublic(eventAttendeePage(data, decodeURIComponent(path.split("/").pop()), params.get("registered") === "1"));
  if (path === "/find-pass") return renderPublic(existingPassPage(params.get("notFound") || ""));
  if (path === "/my-pass") {
    const savedReference = localStorage.getItem("unc-last-pass-ref");
    const savedVisit = data.visits.find(item => item.ref === savedReference);
    if (!savedVisit) return renderPublic(noSavedPassPage());
    renderPublic(passPage(data, savedVisit.ref));
    setTimeout(() => renderQr(savedVisit.ref), 0);
    return;
  }
  if (path.startsWith("/pass/")) {
    renderPublic(passPage(data, decodeURIComponent(path.split("/").pop())));
    setTimeout(() => renderQr(decodeURIComponent(path.split("/").pop())), 0);
    return;
  }
  const requiredRole = path.split("/")[1];
  if (!roleConfig[requiredRole] || currentRole !== requiredRole) {
    location.hash = `#/login/${requiredRole}`;
    return;
  }
  let content = "";
  if (path === "/security") content = securityDashboard(data);
  else if (path === "/security/events") content = securityEventsPage(data, "security");
  else if (path === "/security/event") content = securityEventPage(data, params.get("id") || "", "security");
  else if (path === "/security/verify") content = verificationPage(data, params.get("ref") || "");
  else if (path === "/security/visitor") content = visitorVerificationPage(data, params.get("ref") || "");
  else if (path === "/security/vehicle") content = vehicleVerificationPage(data, params.get("ref") || "");
  else if (path === "/security/destination") content = destinationConfirmationPage(data, params.get("ref") || "");
  else if (path === "/security/checkout") content = checkoutPage(data, params.get("ref") || "");
  else if (path === "/security/visitors" || path === "/security/records") content = visitorMonitoringPage(data);
  else if (path === "/security/vehicles") content = vehicleMonitoringPage(data);
  else if (path === "/destination") content = destinationDashboard(data);
  else if (path === "/destination/scan") content = destinationScanPage(data, params.get("ref") || "");
  else if (path === "/destination/visitors") content = destinationVisitorsPage(data);
  else if (path === "/destination/visitor") content = destinationVisitorPage(data, params.get("ref") || "");
  else if (path === "/destination/confirm") content = officeConfirmationPage(data, params.get("ref") || "");
  else if (path === "/admin") content = adminDashboard(data);
  else if (path === "/admin/visitors") content = visitorManagement(data);
  else if (path === "/admin/vehicles") content = vehicleManagement(data);
  else if (path === "/admin/records") content = adminRecordsPage(data);
  else if (path === "/admin/record") content = recordDetailPage(data, params.get("ref") || "");
  else if (path === "/admin/events") content = securityEventsPage(data, "admin");
  else if (path === "/admin/event") content = securityEventPage(data, params.get("id") || "", "admin");
  else if (path === "/admin/personnel") content = personnelPage(data);
  else if (path === "/admin/offices") content = officesPage(data);
  else if (path === "/admin/reports") content = reportsPage(data);
  else if (path === "/admin/settings") content = settingsPage(data);
  else content = `<div class="card empty"><h2>Page not found</h2></div>`;
  renderShell(content, path);
  if (["/security/event", "/admin/event"].includes(path) && params.get("id")) {
    const eventRecord = data.events.find(item => item.id === params.get("id"));
    if (eventRecord) {
      const eventCheckInParams = new URLSearchParams({ eventCheckIn: eventRecord.id });
      const eventCheckInUrl = `${location.origin}${location.pathname}?${eventCheckInParams}`;
      setTimeout(() => renderQr(eventCheckInUrl, "qr-code", 220), 0);
    }
  }
}

function renderPublic(content) {
  app.innerHTML = content;
  iconRefresh();
}

function renderShell(content, path) {
  const config = roleConfig[currentRole];
  const user = sessionStorage.getItem("unc-active-user") || config.user;
  const initial = initialsFor(user) || config.initial;
  const notificationsRead = sessionStorage.getItem(`unc-notifications-read-${currentRole}`) === "1";
  const notifications = data.activity.slice(0, 3);
  app.innerHTML = `<div class="app-shell">
    <aside id="sidebar-nav" class="sidebar" aria-label="${config.name} navigation">
      <a class="brand" href="#/${currentRole}"><img src="/assets/images/unc-seal.png" alt="UNC seal" /><div><strong>UNC Campus Access</strong><span>Visitor Management System</span></div></a>
      <div class="nav-label">${config.name}</div>
      <nav class="side-nav" aria-label="Module navigation">${config.nav.map(([href,icon,label]) => `<a href="#${href}" class="${path === href ? "active":""}"><i data-lucide="${icon}"></i>${label}</a>`).join("")}</nav>
      <div class="sidebar-footer"><button class="btn btn-secondary" data-action="sign-out"><i data-lucide="log-out"></i> Switch Role</button></div>
    </aside>
    <button class="nav-backdrop" type="button" data-action="close-nav" aria-label="Close menu"></button>
    <div class="app-main">
      <header class="topbar">
        <div class="topbar-left"><small>UNC Campus Access / <strong>${config.name}</strong></small></div>
        <div class="topbar-right">
          <div class="notification-menu">
            <button class="icon-button" data-action="toggle-notifications" aria-label="Notifications" aria-controls="notification-panel" aria-expanded="false"><i data-lucide="bell"></i>${notificationsRead ? "" : `<span class="notification-dot"></span>`}</button>
            <section id="notification-panel" class="notification-panel" aria-label="Recent notifications" hidden>
              <div class="notification-header"><div><strong>Notifications</strong><small>Recent campus activity</small></div><button class="btn btn-ghost btn-sm" type="button" data-action="mark-notifications-read" ${notificationsRead ? "disabled" : ""}>${notificationsRead ? "All read" : "Mark all read"}</button></div>
              <div class="notification-list">
                ${notifications.map(item => `<div class="notification-item ${notificationsRead ? "is-read" : ""}"><span class="notification-icon"><i data-lucide="bell-ring"></i></span><div><strong>${item.text}</strong><p>${item.detail}</p><time>${item.time}</time></div></div>`).join("")}
              </div>
              <a class="notification-footer" href="#/${currentRole}">View dashboard activity <i data-lucide="arrow-right"></i></a>
            </section>
          </div>
          <div class="user-chip"><div class="avatar">${initial}</div><div><strong style="font-size:11px">${user}</strong><small style="display:block;font-size:9px">${config.name}</small></div></div>
        </div>
      </header>
      <main id="main-content" class="content">${content}</main>
    </div>
  </div>`;
  iconRefresh();
}

function showRoleModal(preselect = "") {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="role-title" onclick="event.stopPropagation()">
      <div class="modal-head"><div><h2 id="role-title">Choose your portal</h2><p>Select the workspace assigned to your role.</p></div><button class="icon-button" data-action="close-modal" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="role-grid">
        <a class="role-card" href="#/login/security" data-action="close-modal"><i data-lucide="shield-check"></i><strong>Security Personnel</strong><span>Verify passes and monitor entry or exit</span></a>
        <a class="role-card" href="#/login/destination" data-action="close-modal"><i data-lucide="building-2"></i><strong>Destination Office</strong><span>Review and confirm expected visitors</span></a>
        <a class="role-card" href="#/login/admin" data-action="close-modal"><i data-lucide="chart-no-axes-combined"></i><strong>Head of Security / Admin</strong><span>Manage records, personnel, and reports</span></a>
        <a class="role-card" href="#/visitor" data-action="close-modal"><i data-lucide="user-round"></i><strong>Visitor</strong><span>Register a visit and generate a pass</span></a>
      </div>
      ${preselect ? `<div class="notice">Select the ${preselect} role to open the requested module.</div>` : ""}
    </div>
  </div>`;
  iconRefresh();
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.getElementById("toast-region").append(node);
  setTimeout(() => node.remove(), 3200);
}

function validateVisitSchedule(form) {
  const arrival = form.elements.arrival.value;
  const departure = form.elements.departure.value;
  if (!arrival || !departure) return false;
  const [arrivalHour, arrivalMinute] = arrival.split(":").map(Number);
  const [departureHour, departureMinute] = departure.split(":").map(Number);
  const durationMinutes = (departureHour * 60 + departureMinute) - (arrivalHour * 60 + arrivalMinute);
  if (durationMinutes <= 0) {
    toast("Invalid visit time. Departure must be later on the same day; overnight or 24-hour visitor access is not allowed.");
    return false;
  }
  if (form.elements.visitorType?.value === "frequent") return true;
  if (durationMinutes < 60) {
    toast("Invalid visit time. A visitor registration must be at least 1 hour.");
    return false;
  }
  if (durationMinutes > 600) {
    toast("Invalid visit time. Visits are limited to 10 hours. Longer or 24-hour access must be coordinated with Campus Security.");
    return false;
  }
  return true;
}

function qrValidityFor(values) {
  if (values.visitorType === "frequent") {
    const endDate = new Date(`${values.date}T00:00:00Z`);
    endDate.setDate(endDate.getDate() + 14);
    const validUntil = endDate.toISOString().slice(0, 10);
    return {
      type: "frequent",
      from: values.date,
      until: validUntil,
      label: `${values.date} to ${validUntil} · 15 days`
    };
  }
  return {
    type: "one-time",
    from: `${values.date} ${values.arrival}`,
    until: `${values.date} ${values.departure}`,
    label: `${values.date} · ${values.arrival}–${values.departure} · 1–10 hours`
  };
}

function setVehicleFieldsEnabled(enabled) {
  const fields = document.getElementById("vehicle-fields");
  const hasVehicle = document.getElementById("hasVehicle");
  if (!fields || !hasVehicle) return;
  fields.hidden = !enabled;
  hasVehicle.value = enabled ? "yes" : "";
  fields.querySelectorAll("input, select").forEach(input => {
    input.required = enabled && input.id !== "vehicleTypeOther";
  });
  const otherField = document.getElementById("other-vehicle-type-field");
  const otherInput = document.getElementById("vehicleTypeOther");
  const usesOther = enabled && document.getElementById("vehicleType")?.value === "Other";
  otherField.hidden = !usesOther;
  otherInput.required = usesOther;
  if (!enabled) otherInput.value = "";
}

function updateCompanionRows() {
  const rows = [...document.querySelectorAll(".companion-row")];
  rows.forEach((row, index) => {
    row.querySelector("label").innerHTML = `Companion ${index + 1} full name <span class="required">*</span>`;
    row.querySelector(".companion-remove").hidden = rows.length === 1;
  });
}

function setCompanionFieldsEnabled(enabled) {
  const fields = document.getElementById("companion-fields");
  if (!fields) return;
  fields.hidden = !enabled;
  fields.querySelectorAll('input[name="companionName"]').forEach(input => {
    input.required = enabled;
  });
}

function setFrequentVisitorFieldsEnabled(enabled) {
  const fields = document.getElementById("frequent-visitor-fields");
  if (!fields) return;
  fields.hidden = !enabled;
  fields.querySelectorAll("input, select").forEach(input => {
    input.required = enabled;
  });
  const oneTimePolicy = document.getElementById("one-time-validity-policy");
  const frequentPolicy = document.getElementById("frequent-validity-policy");
  if (oneTimePolicy) oneTimePolicy.hidden = enabled;
  if (frequentPolicy) frequentPolicy.hidden = !enabled;
}

function showRegistrationReview(form) {
  if (!form.checkValidity()) {
    form.reportValidity();
    toast("Please complete all required fields.");
    return;
  }
  if (!validateVisitSchedule(form)) return;
  const formData = new FormData(form);
  const values = Object.fromEntries(formData);
  const companions = values.hasCompanions
    ? formData.getAll("companionName").map(value => String(value).trim()).filter(Boolean)
    : [];
  const setText = (id, value) => {
    document.getElementById(id).textContent = value || "Not provided";
  };
  setText("review-full-name", values.fullName);
  setText("review-phone", values.phone);
  setText("review-email", values.email);
  setText("review-identification", `${values.idType} · ${values.idNumber}`);
  setText("review-visitor-type", values.visitorType === "frequent" ? "Frequent visitor" : "One-time visitor");
  setText("review-frequent-details", values.visitorType === "frequent" ? `${values.frequentReason} · ${values.studentRelationship} of ${values.studentName}` : "Not applicable");
  setText("review-purpose", values.purpose);
  setText("review-destination", values.destination);
  setText("review-person", values.person || "To be confirmed by security");
  setText("review-schedule", `${values.date} · ${values.arrival}–${values.departure}`);
  setText("review-qr-validity", qrValidityFor(values).label);
  setText("review-companions", companions.length ? companions.join(", ") : "No accompanying visitors");
  const vehicle = values.hasVehicle
    ? `${values.vehicleType === "Other" ? values.vehicleTypeOther : values.vehicleType} · ${values.model} · ${values.plate.toUpperCase()} · ${values.color}`
    : "No vehicle";
  setText("review-vehicle", vehicle);
  document.getElementById("registration-step-details").hidden = true;
  document.getElementById("registration-step-vehicle").hidden = true;
  document.getElementById("registration-step-review").hidden = false;
  document.getElementById("registration-review-title").focus();
}

function findVisitFromQr(value) {
  const reference = String(value).trim().toUpperCase();
  return data.visits.find(item => item.ref.toUpperCase() === reference);
}

function isQrExpired(visit) {
  if (!visit?.qrValidUntil) return false;
  const expiry = visit.qrValidityType === "frequent"
    ? new Date(`${visit.qrValidUntil}T23:59:59`)
    : new Date(visit.qrValidUntil.replace(" ", "T"));
  return Date.now() > expiry.getTime();
}

function showScanStatus(message, isError = false) {
  const status = document.getElementById("pass-scan-status");
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? "var(--danger)" : "";
}

async function stopPassScanner() {
  const scanner = passQrScanner;
  passQrScanner = null;
  if (scanner) {
    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch {
      // The scanner may already be stopped after a successful decode.
    }
  }
  const startButton = document.querySelector('[data-action="start-pass-scanner"]');
  const stopButton = document.querySelector('[data-action="stop-pass-scanner"]');
  if (startButton) startButton.hidden = false;
  if (stopButton) stopButton.hidden = true;
}

async function openScannedPass(decodedText) {
  const visit = findVisitFromQr(decodedText);
  if (!visit) {
    showScanStatus("This QR code does not match a registered visit. Try another pass or use email lookup.", true);
    return;
  }
  showScanStatus("Pass found. Opening your visitor pass…");
  await stopPassScanner();
  localStorage.setItem("unc-last-pass-ref", visit.ref);
  location.hash = `#/pass/${encodeURIComponent(visit.ref)}`;
}

function showSecurityScanStatus(message, isError = false) {
  const status = document.getElementById("security-scan-status");
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? "var(--danger)" : "";
}

async function stopSecurityScanner() {
  const scanner = securityQrScanner;
  securityQrScanner = null;
  if (scanner) {
    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch {
      // The scanner can already be stopped after decoding a QR image.
    }
  }
  const startButton = document.querySelector('[data-action="start-security-scanner"]');
  const stopButton = document.querySelector('[data-action="stop-security-scanner"]');
  const placeholder = document.getElementById("security-scan-placeholder");
  if (startButton) startButton.hidden = false;
  if (stopButton) stopButton.hidden = true;
  if (placeholder) placeholder.hidden = false;
}

async function openSecurityVerification(decodedText) {
  const visit = findVisitFromQr(decodedText);
  if (!visit) {
    showSecurityScanStatus("This QR code does not match a registered UNC visit.", true);
    return;
  }
  if (isQrExpired(visit)) {
    showSecurityScanStatus("This visitor QR pass has expired. Ask the visitor to create a new registration.", true);
    return;
  }
  showSecurityScanStatus("Visitor pass found. Opening the verification record…");
  await stopSecurityScanner();
  location.hash = `#/security/visitor?ref=${encodeURIComponent(visit.ref)}`;
}

function showDestinationScanStatus(message, isError = false) {
  const status = document.getElementById("destination-scan-status");
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? "var(--danger)" : "";
}

async function stopDestinationScanner() {
  const scanner = destinationQrScanner;
  destinationQrScanner = null;
  if (scanner) {
    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch {
      // The scanner may already be stopped after a successful decode.
    }
  }
  const startButton = document.querySelector('[data-action="start-destination-scanner"]');
  const stopButton = document.querySelector('[data-action="stop-destination-scanner"]');
  const placeholder = document.getElementById("destination-scan-placeholder");
  if (startButton) startButton.hidden = false;
  if (stopButton) stopButton.hidden = true;
  if (placeholder) placeholder.hidden = false;
}

async function openDestinationVisitor(decodedText) {
  const visit = findVisitFromQr(decodedText);
  if (!visit) {
    showDestinationScanStatus("This QR code does not match a registered visit.", true);
    return;
  }
  if (isQrExpired(visit)) {
    showDestinationScanStatus("This visitor QR pass has expired. A new registration is required.", true);
    return;
  }
  if (!visit.destinations.includes("Registrar's Office")) {
    showDestinationScanStatus("This visitor is expected by a different destination office.", true);
    return;
  }
  showDestinationScanStatus("Visitor found. Opening the office record…");
  await stopDestinationScanner();
  location.hash = `#/destination/visitor?ref=${encodeURIComponent(visit.ref)}`;
}

document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!event.target.closest(".notification-menu")) closeNotifications();
  if (!target) return;
  const action = target.dataset.action;
  if (action === "role-select") showRoleModal();
  if (action === "close-modal") modalRoot.innerHTML = "";
  if (action === "toggle-nav") {
    const isOpen = document.body.classList.toggle("nav-open");
    target.setAttribute("aria-expanded", String(isOpen));
    target.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    closeNotifications();
  }
  if (action === "close-nav") {
    closeNavigation();
    document.querySelector('[data-action="toggle-nav"]')?.focus();
  }
  if (action === "toggle-notifications") {
    const panel = document.getElementById("notification-panel");
    const willOpen = panel.hidden;
    closeNavigation();
    panel.hidden = !willOpen;
    target.setAttribute("aria-expanded", String(willOpen));
  }
  if (action === "mark-notifications-read") {
    sessionStorage.setItem(`unc-notifications-read-${currentRole}`, "1");
    document.querySelector(".notification-dot")?.remove();
    document.querySelectorAll(".notification-item").forEach(item => item.classList.add("is-read"));
    target.textContent = "All read";
    target.disabled = true;
  }
  if (action === "copy-event-link") {
    if (!navigator.clipboard?.writeText) {
      toast("Copy is unavailable. Use the displayed event QR instead.");
      return;
    }
    navigator.clipboard.writeText(target.dataset.url)
      .then(() => toast("Event check-in link copied."))
      .catch(() => toast("Copy failed. Use the displayed event QR instead."));
  }
  if (action === "delete-event") {
    const eventIndex = data.events.findIndex(item => item.id === target.dataset.eventId);
    if (eventIndex < 0 || !confirm("Delete this event and all of its attendee records? This cannot be undone.")) return;
    try {
      await requestJson(`/api/unc/events?eventCode=${encodeURIComponent(target.dataset.eventId)}`, { method: "DELETE" });
      data.events.splice(eventIndex, 1);
      toast("Event deleted.");
      if (location.hash.includes("/event?")) location.hash = `#/${currentRole}/events`;
      else route();
    } catch (error) {
      toast(error.message);
    }
  }
  if (action === "delete-event-attendee") {
    const eventRecord = data.events.find(item => item.id === target.dataset.eventId);
    const attendee = eventRecord?.attendees?.find(item => item.id === target.dataset.attendeeId);
    if (!attendee || !confirm(`Delete the check-in record for ${attendee.fullName}?`)) return;
    try {
      await requestJson(`/api/unc/events/${encodeURIComponent(eventRecord.id)}/attendees?attendeeId=${encodeURIComponent(attendee.id)}`, { method: "DELETE" });
      eventRecord.attendees = eventRecord.attendees.filter(item => item.id !== attendee.id);
      toast("Attendee record deleted.");
      route();
    } catch (error) {
      toast(error.message);
    }
  }
  if (action === "registration-next") {
    const form = document.getElementById("registration-form");
    if (!form.checkValidity()) {
      form.reportValidity();
      toast("Please complete all required fields.");
      return;
    }
    if (!validateVisitSchedule(form)) return;
    document.getElementById("registration-step-details").hidden = true;
    document.getElementById("registration-step-vehicle").hidden = false;
    document.getElementById("vehicle-question-title").focus();
  }
  if (action === "add-companion") {
    const list = document.getElementById("companion-list");
    if (list.children.length >= 5) {
      toast("You can register up to five accompanying visitors.");
      return;
    }
    list.insertAdjacentHTML("beforeend", `<div class="companion-row"><div class="field"><label>Companion full name <span class="required">*</span></label><input name="companionName" type="text" required placeholder="Enter companion's full name" /></div><button class="icon-button companion-remove" type="button" data-action="remove-companion" aria-label="Remove companion"><i data-lucide="trash-2"></i></button></div>`);
    updateCompanionRows();
    iconRefresh();
    list.lastElementChild.querySelector("input").focus();
  }
  if (action === "remove-companion") {
    const row = target.closest(".companion-row");
    const list = document.getElementById("companion-list");
    if (list.children.length > 1) row.remove();
    updateCompanionRows();
  }
  if (action === "registration-back") {
    document.getElementById("registration-step-vehicle").hidden = true;
    document.getElementById("registration-step-details").hidden = false;
    document.querySelector('[data-action="registration-next"]').focus();
  }
  if (action === "registration-vehicle-yes") {
    setVehicleFieldsEnabled(true);
    document.getElementById("vehicle-choice-actions").hidden = true;
    document.getElementById("vehicle-review").hidden = false;
    document.getElementById("vehicleType").focus();
  }
  if (action === "registration-vehicle-no") {
    setVehicleFieldsEnabled(false);
    showRegistrationReview(document.getElementById("registration-form"));
  }
  if (action === "registration-review") {
    showRegistrationReview(document.getElementById("registration-form"));
  }
  if (action === "registration-edit-details") {
    document.getElementById("registration-step-review").hidden = true;
    document.getElementById("registration-step-details").hidden = false;
    document.getElementById("fullName").focus();
  }
  if (action === "registration-edit-vehicle") {
    document.getElementById("registration-step-review").hidden = true;
    document.getElementById("registration-step-vehicle").hidden = false;
    document.getElementById("vehicle-choice-actions").hidden = false;
    document.getElementById("vehicle-fields").hidden = true;
    document.getElementById("vehicle-review").hidden = true;
    document.getElementById("vehicle-question-title").focus();
  }
  if (action === "sign-out") {
    sessionStorage.removeItem("unc-active-role");
    sessionStorage.removeItem("unc-active-user");
    currentRole = "";
    location.hash = "#/";
  }
  if (action === "print-pass" || action === "print-report") window.print();
  if (action === "lookup-pass") {
    const ref = prompt("Enter your visit reference (try UNC-2025-1048):");
    if (ref) location.hash = `#/pass/${encodeURIComponent(ref.trim().toUpperCase())}`;
  }
  if (action === "start-pass-scanner") {
    if (!window.Html5Qrcode) {
      showScanStatus("The QR scanner could not load. Use reference or email lookup instead.", true);
      return;
    }
    if (passQrScanner?.isScanning) return;
    passQrScanner = new window.Html5Qrcode("pass-qr-reader");
    target.hidden = true;
    const stopButton = document.querySelector('[data-action="stop-pass-scanner"]');
    if (stopButton) stopButton.hidden = false;
    showScanStatus("Requesting camera access…");
    passQrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      decodedText => openScannedPass(decodedText),
      () => {}
    ).then(() => showScanStatus("Position the QR code inside the scanning frame."))
      .catch(async () => {
        showScanStatus("Camera access was denied or unavailable. Upload a QR image or use manual lookup.", true);
        await stopPassScanner();
      });
  }
  if (action === "stop-pass-scanner") {
    stopPassScanner().then(() => showScanStatus("Camera stopped. You can restart scanning at any time."));
  }
  if (action === "start-security-scanner") {
    if (!window.Html5Qrcode) {
      showSecurityScanStatus("The QR scanner could not load. Use reference lookup instead.", true);
      return;
    }
    if (securityQrScanner?.isScanning) return;
    securityQrScanner = new window.Html5Qrcode("security-qr-reader");
    target.hidden = true;
    const stopButton = document.querySelector('[data-action="stop-security-scanner"]');
    const placeholder = document.getElementById("security-scan-placeholder");
    if (stopButton) stopButton.hidden = false;
    if (placeholder) placeholder.hidden = true;
    showSecurityScanStatus("Requesting camera access…");
    securityQrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      decodedText => openSecurityVerification(decodedText),
      () => {}
    ).then(() => showSecurityScanStatus("Position the visitor QR code inside the scanning frame."))
      .catch(async () => {
        showSecurityScanStatus("Camera access was denied or unavailable. Upload a QR image or use reference lookup.", true);
        await stopSecurityScanner();
      });
  }
  if (action === "stop-security-scanner") {
    stopSecurityScanner().then(() => showSecurityScanStatus("Camera stopped. You can restart scanning at any time."));
  }
  if (action === "start-destination-scanner") {
    if (!window.Html5Qrcode) {
      showDestinationScanStatus("The QR scanner could not load. Use reference lookup instead.", true);
      return;
    }
    if (destinationQrScanner?.isScanning) return;
    destinationQrScanner = new window.Html5Qrcode("destination-qr-reader");
    target.hidden = true;
    const stopButton = document.querySelector('[data-action="stop-destination-scanner"]');
    const placeholder = document.getElementById("destination-scan-placeholder");
    if (stopButton) stopButton.hidden = false;
    if (placeholder) placeholder.hidden = true;
    showDestinationScanStatus("Requesting camera access…");
    destinationQrScanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      decodedText => openDestinationVisitor(decodedText),
      () => {}
    ).then(() => showDestinationScanStatus("Position the visitor QR code inside the scanning frame."))
      .catch(async () => {
        showDestinationScanStatus("Camera access was denied or unavailable. Upload an image or use reference lookup.", true);
        await stopDestinationScanner();
      });
  }
  if (action === "stop-destination-scanner") {
    stopDestinationScanner().then(() => showDestinationScanStatus("Camera stopped. You can restart scanning at any time."));
  }
  if (action === "visit-status") {
    const visit = data.visits.find(v => v.ref === target.dataset.ref);
    if (!visit || !confirm(`${target.dataset.status === "inside" ? "Approve entry for" : target.dataset.status === "completed" ? "Confirm exit for" : "Deny entry for"} ${visit.ref}?`)) return;
    visit.status = target.dataset.status;
    visit.verified = true;
    const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (visit.status === "inside") visit.entryTime = now;
    if (visit.status === "completed") visit.exitTime = now;
    const visitor = data.visitors.find(person => person.id === visit.visitorId);
    const actionText = visit.status === "inside" ? `Entry approved for ${visitor?.name || visit.ref}` : visit.status === "completed" ? `Exit confirmed for ${visitor?.name || visit.ref}` : `Entry denied for ${visitor?.name || visit.ref}`;
    data.activity.unshift({ text: actionText, detail: `${visit.ref} · ${visit.destinations[0]}`, time: now });
    saveData(data);
    toast(visit.status === "inside" ? "Visitor entry approved." : visit.status === "completed" ? "Visitor exit confirmed." : "Visitor entry denied.");
    location.hash = visit.status === "completed" ? "#/security/checkout" : "#/security/visitors";
  }
  if (action === "destination-status") {
    const visit = data.visits.find(v => v.ref === target.dataset.ref);
    if (!visit || !confirm(`Update destination status to ${target.dataset.status}?`)) return;
    visit.destinationStatus = target.dataset.status;
    const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (target.dataset.status === "confirmed") visit.destinationTime = now;
    if (target.dataset.status === "pending") visit.destinationTime = "";
    const person = data.visitors.find(item => item.id === visit.visitorId);
    data.activity.unshift({ text: target.dataset.status === "confirmed" ? `Destination arrival confirmed for ${person?.name || visit.ref}` : `Destination status changed to ${target.dataset.status}`, detail: `${visit.destinations[0]} · ${visit.ref}`, time: now });
    saveData(data); toast(target.dataset.status === "confirmed" ? "Visitor arrival confirmed." : "Destination record updated."); route();
  }
  if (action === "reset-data" && confirm("Reset all demonstration data? This cannot be undone.")) {
    data = resetData(); toast("Demo data restored."); route();
  }
  if (action === "export-data") {
    downloadFile(`unc-campus-access-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json");
    toast("Local data export created.");
  }
  if (action === "export-records") {
    const columns = ["Reference", "Visitor", "Date", "Arrival", "Departure", "Destination", "Purpose", "Status", "Entry Time", "Exit Time", "Destination Status", "Vehicle Plate"];
    const rows = data.visits.map(visit => {
      const person = data.visitors.find(item => item.id === visit.visitorId);
      const vehicle = data.vehicles.find(item => item.id === visit.vehicleId);
      return [visit.ref, person?.name || "", visit.date, visit.arrival, visit.departure, visit.destinations.join(" / "), visit.purpose, visit.status, visit.entryTime, visit.exitTime, visit.destinationStatus, vehicle?.plate || ""];
    });
    const csv = [columns, ...rows].map(row => row.map(value => `"${String(value || "").replaceAll('"', '""')}"`).join(",")).join("\n");
    downloadFile(`unc-visit-records-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv");
    toast("Visit record export created.");
  }
  if (action === "demo-add" || action === "demo-edit") toast("Demo control ready for future backend integration.");
});

document.addEventListener("change", (event) => {
  if (event.target.name === "visitorType") {
    setFrequentVisitorFieldsEnabled(event.target.value === "frequent");
    if (event.target.value === "frequent") document.getElementById("frequentReason")?.focus();
  }
  if (event.target.id === "hasCompanions") {
    setCompanionFieldsEnabled(event.target.checked);
    if (event.target.checked) document.querySelector('#companion-fields input[name="companionName"]')?.focus();
  }
  if (event.target.id === "vehicleType") {
    const otherField = document.getElementById("other-vehicle-type-field");
    const otherInput = document.getElementById("vehicleTypeOther");
    const usesOther = event.target.value === "Other" && document.getElementById("hasVehicle")?.value === "yes";
    otherField.hidden = !usesOther;
    otherInput.required = usesOther;
    if (!usesOther) otherInput.value = "";
  }
  if (event.target.id === "destination") {
    const needsAssistance = event.target.value === "Campus Assistance / Destination to be confirmed";
    const person = document.getElementById("person");
    const requiredMark = document.getElementById("person-required");
    const help = document.getElementById("destination-help");
    const personHelp = document.getElementById("person-help");
    person.required = !needsAssistance;
    person.placeholder = needsAssistance ? "Optional — destination will be confirmed on arrival" : "";
    requiredMark.hidden = needsAssistance;
    help.hidden = !needsAssistance;
    personHelp.hidden = !needsAssistance;
  }
  if (event.target.id === "pass-qr-file") {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!window.Html5Qrcode) {
      showScanStatus("The QR scanner could not load. Use reference or email lookup instead.", true);
      return;
    }
    stopPassScanner().then(async () => {
      passQrScanner = new window.Html5Qrcode("pass-qr-reader");
      showScanStatus("Reading the selected QR image…");
      try {
        const decodedText = await passQrScanner.scanFile(file, true);
        await openScannedPass(decodedText);
      } catch {
        showScanStatus("No valid visitor QR code was found in that image.", true);
        await stopPassScanner();
      }
    });
  }
  if (event.target.id === "security-qr-file") {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!window.Html5Qrcode) {
      showSecurityScanStatus("The QR scanner could not load. Use reference lookup instead.", true);
      return;
    }
    stopSecurityScanner().then(async () => {
      securityQrScanner = new window.Html5Qrcode("security-qr-reader");
      showSecurityScanStatus("Reading the selected QR image…");
      try {
        const decodedText = await securityQrScanner.scanFile(file, true);
        await openSecurityVerification(decodedText);
      } catch {
        showSecurityScanStatus("No valid UNC visitor QR code was found in that image.", true);
        await stopSecurityScanner();
      }
    });
  }
  if (event.target.id === "destination-qr-file") {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!window.Html5Qrcode) {
      showDestinationScanStatus("The QR scanner could not load. Use reference lookup instead.", true);
      return;
    }
    stopDestinationScanner().then(async () => {
      destinationQrScanner = new window.Html5Qrcode("destination-qr-reader");
      showDestinationScanStatus("Reading the selected QR image…");
      try {
        const decodedText = await destinationQrScanner.scanFile(file, true);
        await openDestinationVisitor(decodedText);
      } catch {
        showDestinationScanStatus("No valid UNC visitor QR code was found in that image.", true);
        await stopDestinationScanner();
      }
    });
  }
});

document.addEventListener("submit", async (event) => {
  if (event.target.id === "admin-settings-form") {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target));
    localStorage.setItem("unc-admin-preferences", JSON.stringify({ density: values.density.toLowerCase(), timeFormat: values.timeFormat }));
    toast("Interface preferences saved.");
    return;
  }
  if (event.target.id === "role-login-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const role = form.dataset.loginRole;
    const values = Object.fromEntries(new FormData(form));
    const credentials = frontendCredentials[role];
    const account = getStaffAccounts().find(item =>
      item.role === role &&
      item.username.toLowerCase() === values.username.trim().toLowerCase() &&
      item.password === values.password
    );
    const usesDemoAccount = credentials && values.username === credentials.username && values.password === credentials.password;
    if (account || usesDemoAccount) {
      currentRole = role;
      sessionStorage.setItem("unc-active-role", role);
      sessionStorage.setItem("unc-active-user", account?.fullName || roleConfig[role].user);
      location.hash = `#/${role}`;
    } else {
      location.hash = `#/login/${role}?error=1`;
    }
    return;
  }
  if (event.target.id === "staff-account-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) {
      form.reportValidity();
      toast("Please complete all account fields.");
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    if (values.password !== values.confirmPassword) {
      toast("The passwords do not match.");
      document.getElementById("staffConfirmPassword").focus();
      return;
    }
    const role = form.dataset.accountRole;
    const accounts = getStaffAccounts();
    const username = values.username.trim();
    if (accounts.some(item => item.role === role && item.username.toLowerCase() === username.toLowerCase())) {
      toast("That username is already registered for this portal.");
      document.getElementById("staffUsername").focus();
      return;
    }
    accounts.push({
      id: `STAFF-${Date.now()}`,
      role,
      fullName: values.fullName.trim(),
      username,
      password: values.password
    });
    saveStaffAccounts(accounts);
    location.hash = `#/login/${role}?created=1`;
    return;
  }
  if (event.target.id === "registration-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) { form.reportValidity(); toast("Please complete all required fields."); return; }
    if (!validateVisitSchedule(form)) return;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData);
    const companions = values.hasCompanions
      ? formData.getAll("companionName").map(value => String(value).trim()).filter(Boolean)
      : [];
    const visitorId = `VIS-${String(data.visitors.length + 1).padStart(3,"0")}`;
    const ref = makeReference();
    const qrValidity = qrValidityFor(values);
    data.visitors.push({
      id: visitorId,
      name: values.fullName,
      phone: values.phone,
      email: values.email,
      idType: values.idType,
      idNumber: values.idNumber,
      visitorType: values.visitorType,
      frequentReason: values.visitorType === "frequent" ? values.frequentReason : "",
      studentName: values.visitorType === "frequent" ? values.studentName : "",
      studentRelationship: values.visitorType === "frequent" ? values.studentRelationship : ""
    });
    let vehicleId = "";
    if (values.hasVehicle) {
      vehicleId = `VEH-${String(data.vehicles.length + 1).padStart(3,"0")}`;
      data.vehicles.push({ id: vehicleId, type: values.vehicleType === "Other" ? values.vehicleTypeOther.trim() : values.vehicleType, plate: values.plate.toUpperCase(), color: values.color, model: values.model });
    }
    data.visits.unshift({ ref, visitorId, purpose: values.purpose, destinations: [values.destination], person: values.person || "To be confirmed by security", companions, date: values.date, arrival: values.arrival, departure: values.departure, qrValidityType: qrValidity.type, qrValidFrom: qrValidity.from, qrValidUntil: qrValidity.until, status: "pending", verified: false, entryTime: "", exitTime: "", vehicleId, destinationStatus: "pending" });
    saveData(data);
    localStorage.setItem("unc-last-pass-ref", ref);
    location.hash = `#/pass/${ref}`;
  }
  if (event.target.id === "event-registration-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) { form.reportValidity(); toast("Please complete all required fields."); return; }
    const values = Object.fromEntries(new FormData(form));
    if (values.arrival >= values.departure) { toast("Event end time must be later than its start time."); return; }
    try {
      const result = await requestJson("/api/unc/events", {
        method: "POST",
        body: JSON.stringify({
          name: values.eventName,
          category: values.category,
          date: values.date,
          arrival: values.arrival,
          departure: values.departure,
          venue: values.venue,
          organizer: values.organizer,
          organizerEmail: values.organizerEmail,
          expectedAttendees: Number(values.expectedAttendees),
          audience: values.audience,
          description: values.description
        })
      });
      data.events.push(result.event);
      location.hash = `#/event-confirmation/${result.event.id}`;
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  if (event.target.id === "event-attendee-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) {
      form.reportValidity();
      toast("Please complete the required attendee information.");
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    try {
      await requestJson(`/api/unc/events/${encodeURIComponent(form.dataset.eventId)}/attendees`, {
        method: "POST",
        body: JSON.stringify({
          fullName: values.fullName,
          phone: values.phone,
          email: values.email,
          attendeeType: values.attendeeType
        })
      });
      location.assign(`${location.origin}${location.pathname}?eventCheckIn=${encodeURIComponent(form.dataset.eventId)}&registered=1`);
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  if (event.target.id === "lookup-form") {
    event.preventDefault();
    const ref = new FormData(event.target).get("reference").trim().toUpperCase();
    location.hash = `#/security/verify?ref=${encodeURIComponent(ref)}`;
  }
  if (event.target.id === "checkout-lookup-form") {
    event.preventDefault();
    const ref = new FormData(event.target).get("reference").trim().toUpperCase();
    location.hash = `#/security/checkout?ref=${encodeURIComponent(ref)}`;
  }
  if (event.target.id === "destination-lookup-form") {
    event.preventDefault();
    const ref = new FormData(event.target).get("reference").trim().toUpperCase();
    location.hash = `#/destination/scan?ref=${encodeURIComponent(ref)}`;
  }
  if (event.target.id === "existing-pass-form") {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const lookup = String(new FormData(form).get("lookup")).trim();
    const normalized = lookup.toLowerCase();
    let visit = data.visits.find(item => item.ref.toLowerCase() === normalized);
    if (!visit) {
      const visitor = data.visitors.find(item => item.email.toLowerCase() === normalized);
      if (visitor) visit = data.visits.find(item => item.visitorId === visitor.id);
    }
    if (visit) {
      localStorage.setItem("unc-last-pass-ref", visit.ref);
      location.hash = `#/pass/${encodeURIComponent(visit.ref)}`;
    }
    else location.hash = `#/find-pass?notFound=${encodeURIComponent(lookup)}`;
  }
});

document.addEventListener("input", (event) => {
  if (["admin-visitor-search", "admin-visitor-frequency"].includes(event.target.id)) {
    const query = (document.getElementById("admin-visitor-search")?.value || "").toLowerCase();
    const frequency = document.getElementById("admin-visitor-frequency")?.value || "";
    document.querySelectorAll("#admin-visitor-table tbody tr").forEach(row => {
      row.hidden = !row.dataset.search.includes(query) || (frequency && row.dataset.frequency !== frequency);
    });
    return;
  }
  if (["admin-vehicle-search", "admin-vehicle-status"].includes(event.target.id)) {
    const query = (document.getElementById("admin-vehicle-search")?.value || "").toLowerCase();
    const status = document.getElementById("admin-vehicle-status")?.value || "";
    document.querySelectorAll("#admin-vehicle-table tbody tr").forEach(row => {
      row.hidden = !row.dataset.search.includes(query) || (status && row.dataset.status !== status);
    });
    return;
  }
  if (["admin-record-search", "admin-record-status", "admin-record-destination", "admin-record-date"].includes(event.target.id)) {
    const query = (document.getElementById("admin-record-search")?.value || "").toLowerCase();
    const status = document.getElementById("admin-record-status")?.value || "";
    const destination = document.getElementById("admin-record-destination")?.value || "";
    const date = document.getElementById("admin-record-date")?.value || "";
    document.querySelectorAll("#admin-record-table tbody tr").forEach(row => {
      row.hidden = !row.dataset.search.includes(query) || (status && row.dataset.status !== status) || (destination && !row.dataset.destination.split("|").includes(destination)) || (date && row.dataset.date !== date);
    });
    return;
  }
  if (["destination-visitor-search", "destination-status-filter", "destination-date-filter"].includes(event.target.id)) {
    const query = (document.getElementById("destination-visitor-search")?.value || "").toLowerCase();
    const status = document.getElementById("destination-status-filter")?.value || "";
    const date = document.getElementById("destination-date-filter")?.value || "";
    document.querySelectorAll("#destination-records-table tbody tr").forEach(row => {
      row.hidden = !row.dataset.search.includes(query) || (status && row.dataset.status !== status) || (date && row.dataset.date !== date);
    });
    return;
  }
  if (["vehicle-search", "vehicle-status-filter"].includes(event.target.id)) {
    const query = (document.getElementById("vehicle-search")?.value || "").toLowerCase();
    const status = document.getElementById("vehicle-status-filter")?.value || "";
    document.querySelectorAll("#vehicle-records-table tbody tr").forEach(row => {
      row.hidden = !row.dataset.search.includes(query) || (status && row.dataset.status !== status);
    });
    return;
  }
  if (!["record-search","status-filter","date-filter"].includes(event.target.id)) return;
  const query = (document.getElementById("record-search")?.value || "").toLowerCase();
  const status = document.getElementById("status-filter")?.value || "";
  const date = document.getElementById("date-filter")?.value || "";
  document.querySelectorAll("#records-table tbody tr").forEach(row => {
    row.hidden = !row.dataset.search.includes(query) || (status && row.dataset.status !== status) || (date && row.dataset.date !== date);
  });
});

window.addEventListener("hashchange", route);
if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", route, { once: true });
else route();
setInterval(() => {
  const path = (location.hash.slice(1) || "/").split("?")[0];
  if (!document.hidden && ["/security/events", "/security/event", "/admin/events", "/admin/event"].includes(path)) route();
}, 5000);
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const notificationsWereOpen = !document.getElementById("notification-panel")?.hidden;
  const navigationWasOpen = document.body.classList.contains("nav-open");
  closeNotifications();
  closeNavigation();
  if (notificationsWereOpen) document.querySelector('[data-action="toggle-notifications"]')?.focus();
  else if (navigationWasOpen) document.querySelector('[data-action="toggle-nav"]')?.focus();
});

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
