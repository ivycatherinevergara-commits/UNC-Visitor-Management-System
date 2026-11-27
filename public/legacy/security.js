import { visitorFor, vehicleFor } from "./storage.js";

const statusBadge = status => `<span class="badge badge-${status}">${status}</span>`;
const initials = name => name.split(" ").map(x => x[0]).slice(0, 2).join("");
const findVisit = (data, ref) => data.visits.find(visit => visit.ref.toLowerCase() === ref.toLowerCase());
const detailRow = (label, value) => `<div class="detail-row"><span>${label}</span><strong>${value || "—"}</strong></div>`;

function flowSteps(active, hasVehicle = true) {
  const steps = [
    ["scan-line", "Find pass"],
    ["user-check", "Visitor"],
    ...(hasVehicle ? [["car-front", "Vehicle"]] : []),
    ["building-2", "Destination"],
    ["shield-check", "Decision"]
  ];
  return `<ol class="security-flow" aria-label="Verification progress">${steps.map(([icon, label], index) => `
    <li class="${index < active ? "complete" : index === active ? "active" : ""}">
      <span><i data-lucide="${index < active ? "check" : icon}"></i></span><small>${label}</small>
    </li>`).join("")}</ol>`;
}

function notFound(ref, back = "/security/verify") {
  return `${heading("Record not found", "The requested visit could not be found.")}
    <section class="card empty"><i data-lucide="search-x"></i><h2>No matching visit</h2><p>There is no visitor record for <strong>${ref || "this reference"}</strong>.</p><a class="btn btn-primary" href="#${back}">Return to lookup</a></section>`;
}

export function securityDashboard(data) {
  const today = new Date().toISOString().slice(0, 10);
  const todaysVisits = data.visits.filter(visit => visit.date === today);
  const stats = [
    ["Expected today", todaysVisits.length, "calendar-days"],
    ["Awaiting verification", todaysVisits.filter(v => ["pending", "scheduled"].includes(v.status)).length, "clock-3"],
    ["Currently inside", data.visits.filter(v => v.status === "inside").length, "log-in"],
    ["Completed today", todaysVisits.filter(v => v.status === "completed").length, "circle-check"],
    ["Vehicles on campus", data.visits.filter(v => v.status === "inside" && v.vehicleId).length, "car-front"]
  ];
  return `${heading("Security dashboard", "Monitor today's visitor and vehicle activity from one workspace.", `<a href="#/security/verify" class="btn btn-primary"><i data-lucide="scan-line"></i> Scan or Verify</a>`)}
    <div class="stats-grid">${stats.map(([label, value, icon]) => stat(label, value, icon)).join("")}</div>
    <div class="security-quick-grid">
      <a href="#/security/verify" class="security-quick-card"><span><i data-lucide="scan-line"></i></span><div><strong>Verify an arrival</strong><small>Scan a QR pass or search a reference</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/security/checkout" class="security-quick-card"><span><i data-lucide="log-out"></i></span><div><strong>Check out a visitor</strong><small>Record departure and campus exit</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/security/vehicles" class="security-quick-card"><span><i data-lucide="car-front"></i></span><div><strong>Monitor vehicles</strong><small>Review vehicle and plate records</small></div><i data-lucide="arrow-right"></i></a>
    </div>
    <div class="grid-main">
      <section class="card"><div class="card-header"><h2>Today's visitor activity</h2><a href="#/security/visitors" class="btn btn-secondary btn-sm">View all</a></div>${visitTable(data, todaysVisits.slice(0, 6))}</section>
      <section class="card"><div class="card-header"><h2>Recent updates</h2></div><div class="activity-list">${data.activity.slice(0, 6).map(a => `<div class="activity-item"><div class="activity-icon"><i data-lucide="activity"></i></div><div><strong>${a.text}</strong><p>${a.detail}</p></div><time>${a.time}</time></div>`).join("")}</div></section>
    </div>`;
}

export function securityEventsPage(data, portal = "security") {
  const events = [...data.events].sort((a, b) => `${a.date}${a.arrival}`.localeCompare(`${b.date}${b.arrival}`));
  return `${heading("Event check-in", "Open an event QR for attendees and monitor submitted check-in records.")}
    <div class="event-security-grid">
      ${events.map(event => `<article class="card event-security-card">
        <div class="event-security-date"><strong>${event.date.slice(8, 10)}</strong><span>${new Date(`${event.date}T00:00:00Z`).toLocaleString("en", { month: "short", timeZone: "UTC" })}</span></div>
        <div><div class="eyebrow">${event.category || "Campus event"}</div><h2>${event.name}</h2><p>${event.venue} · ${event.arrival}–${event.departure}</p><span class="badge badge-confirmed">${event.attendees?.length || 0} checked in</span></div>
        <div class="event-security-actions"><a class="btn btn-primary" href="#/${portal}/event?id=${encodeURIComponent(event.id)}"><i data-lucide="qr-code"></i> Open Event QR</a><button class="btn btn-danger" type="button" data-action="delete-event" data-event-id="${event.id}"><i data-lucide="trash-2"></i> Delete</button></div>
      </article>`).join("")}
      ${events.length ? "" : `<section class="card empty"><i data-lucide="calendar-days"></i><h2>No shared events yet</h2><p>Events registered through the visitor portal will appear here automatically.</p></section>`}
    </div>`;
}

export function securityEventPage(data, eventId, portal = "security") {
  const event = data.events.find(item => item.id === eventId);
  if (!event) return `${heading("Event not found", "The requested event does not exist.", `<a class="btn btn-secondary" href="#/${portal}/events"><i data-lucide="arrow-left"></i> All Events</a>`)}<section class="card empty"><i data-lucide="calendar-x"></i><p>No event matches this record.</p></section>`;
  const checkInParams = new URLSearchParams({ eventCheckIn: event.id });
  const checkInUrl = `${location.origin}${location.pathname}?${checkInParams}`;
  const attendees = event.attendees || [];
  return `${heading(event.name, "Display this QR at the event entrance so each attendee can complete the check-in form.", `<div class="actions"><a class="btn btn-secondary" href="#/${portal}/events"><i data-lucide="arrow-left"></i> All Events</a><button class="btn btn-danger" type="button" data-action="delete-event" data-event-id="${event.id}"><i data-lucide="trash-2"></i> Delete Event</button></div>`)}
    <div class="event-qr-layout">
      <section class="card event-qr-card">
        <div class="eyebrow">Attendee check-in QR</div>
        <div id="qr-code" class="qr-box event-qr-box"></div>
        <strong>${event.id}</strong>
        <p>Attendees scan this code using their phone camera. The QR opens the event's short registration form.</p>
        <button class="btn btn-secondary btn-block" type="button" data-action="copy-event-link" data-url="${checkInUrl}"><i data-lucide="copy"></i> Copy Check-In Link</button>
      </section>
      <section class="card">
        <div class="card-header"><div><h2>Event information</h2><p class="card-subtitle">${attendees.length} attendee${attendees.length === 1 ? "" : "s"} recorded</p></div><span class="badge badge-scheduled">${event.status}</span></div>
        <div class="detail-list">
          ${detailRow("Schedule", `${event.date} · ${event.arrival}–${event.departure}`)}
          ${detailRow("Venue", event.venue)}
          ${detailRow("Organizer", event.organizer)}
          ${detailRow("Expected attendance", event.expectedAttendees)}
          ${detailRow("Intended audience", event.audience)}
        </div>
      </section>
    </div>
    <section class="card event-attendee-records">
      <div class="card-header"><div><h2>Attendee records</h2><p class="card-subtitle">Shared submissions appear automatically from attendee phones</p></div><span class="badge badge-confirmed">${attendees.length}</span></div>
      ${attendees.length ? `<div class="table-wrap"><table><thead><tr><th>Attendee</th><th>Type</th><th>Contact</th><th>Check-in time</th><th></th></tr></thead><tbody>${attendees.map(attendee => `<tr><td><strong>${attendee.fullName}</strong><br><small class="muted">${attendee.email || "No email provided"}</small></td><td>${attendee.attendeeType}</td><td>${attendee.phone}</td><td>${new Date(attendee.checkedInAt).toLocaleString()}</td><td><button class="btn btn-danger btn-sm" type="button" data-action="delete-event-attendee" data-event-id="${event.id}" data-attendee-id="${attendee.id}" aria-label="Delete ${attendee.fullName}"><i data-lucide="trash-2"></i> Delete</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty compact-empty"><i data-lucide="users"></i><p>No attendees have completed the event form yet.</p></div>`}
    </section>`;
}

export function verificationPage(data, foundRef = "") {
  const visit = foundRef ? findVisit(data, foundRef) : null;
  const visitor = visit && visitorFor(data, visit);
  return `${heading("Scan or find visitor pass", "Begin verification using the visitor's QR code or visit reference.")}
    ${flowSteps(0)}
    <div class="grid-2">
      <section class="card">
        <div class="card-header"><div><h2>Scan QR pass</h2><p class="card-subtitle">Use the device camera or select a QR image.</p></div></div>
        <div class="pass-scan-card">
          <div id="security-qr-reader" class="pass-qr-reader" aria-label="Security QR scanner"></div>
          <div class="scan-placeholder" id="security-scan-placeholder"><i data-lucide="scan-line"></i><strong>Ready to scan</strong><small>Camera access begins only when you select start.</small></div>
          <div class="scan-actions">
            <button class="btn btn-primary" data-action="start-security-scanner"><i data-lucide="camera"></i> Start Camera</button>
            <button class="btn btn-secondary" data-action="stop-security-scanner" hidden><i data-lucide="camera-off"></i> Stop Camera</button>
            <label class="btn btn-secondary file-button"><i data-lucide="image-up"></i> Upload QR Image<input id="security-qr-file" type="file" accept="image/*" /></label>
          </div>
          <p id="security-scan-status" class="scan-status" aria-live="polite">The QR code should contain a valid UNC visit reference.</p>
        </div>
      </section>
      <section class="card">
        <div class="card-header"><div><h2>Reference lookup</h2><p class="card-subtitle">Enter the reference printed below the visitor QR code.</p></div></div>
        <form id="lookup-form" class="toolbar"><div class="search-field"><i data-lucide="search"></i><input name="reference" placeholder="e.g. UNC-2025-1048" value="${foundRef}" required /></div><button class="btn btn-primary">Find record</button></form>
        ${foundRef && !visit ? `<div class="notice notice-danger">No visit record matches this reference. Check the code and try again.</div>` : ""}
        ${visit ? `<div class="lookup-result security-result">
          <div class="card-header"><div class="person"><span class="avatar">${initials(visitor.name)}</span><div><h3>${visitor.name}</h3><small class="muted">${visit.ref}</small></div></div>${statusBadge(visit.status)}</div>
          <div class="detail-list">
            ${detailRow("Visit schedule", `${visit.date} · ${visit.arrival}–${visit.departure}`)}
            ${detailRow("Destination", visit.destinations.join(", "))}
            ${detailRow("Purpose", visit.purpose)}
          </div>
          <a class="btn btn-primary btn-block" href="#/security/visitor?ref=${encodeURIComponent(visit.ref)}"><i data-lucide="user-check"></i> Review Visitor Information</a>
        </div>` : `<div class="verification-help"><i data-lucide="badge-check"></i><h3>Verification sequence</h3><p>Review the visitor's ID, vehicle details when applicable, and destination status before making an entry decision.</p></div>`}
      </section>
    </div>`;
}

export function visitorVerificationPage(data, ref) {
  const visit = findVisit(data, ref);
  if (!visit) return notFound(ref);
  const visitor = visitorFor(data, visit);
  const vehicle = vehicleFor(data, visit);
  const qrExpiry = visit.qrValidUntil
    ? new Date(visit.qrValidityType === "frequent" ? `${visit.qrValidUntil}T23:59:59` : visit.qrValidUntil.replace(" ", "T"))
    : null;
  const qrExpired = qrExpiry ? Date.now() > qrExpiry.getTime() : false;
  const next = vehicle ? `/security/vehicle?ref=${encodeURIComponent(ref)}` : `/security/destination?ref=${encodeURIComponent(ref)}`;
  return `${heading("Verify visitor information", "Compare the registration details with the visitor and their valid identification.")}
    ${flowSteps(1, Boolean(vehicle))}
    ${qrExpired ? `<div class="notice notice-danger"><strong>Expired QR pass.</strong> This registration is outside its allowed validity period. Ask the visitor to submit a new registration.</div>` : ""}
    <div class="security-review-grid">
      <section class="card">
        <div class="review-identity"><span class="avatar review-avatar">${initials(visitor.name)}</span><div><div class="eyebrow">Registered visitor</div><h2>${visitor.name}</h2><p>${visit.ref}</p></div>${statusBadge(visit.status)}</div>
        <div class="review-details">
          ${detailRow("Contact number", visitor.phone)}
          ${detailRow("Email address", visitor.email)}
          ${detailRow("ID type", visitor.idType)}
          ${detailRow("Registered ID", visitor.idNumber)}
          ${detailRow("Visitor type", visitor.visitorType === "frequent" ? "Frequent visitor" : "One-time visitor")}
          ${visitor.visitorType === "frequent" ? detailRow("Frequent visit details", `${visitor.frequentReason} · ${visitor.studentRelationship} of ${visitor.studentName}`) : ""}
          ${detailRow("Visit date", visit.date)}
          ${detailRow("Expected time", `${visit.arrival}–${visit.departure}`)}
          ${detailRow("QR validity", visit.qrValidFrom && visit.qrValidUntil ? (visit.qrValidityType === "frequent" ? `${visit.qrValidFrom} to ${visit.qrValidUntil} · 15 days` : `${visit.qrValidFrom} to ${visit.qrValidUntil} · 1–10 hours`) : `${visit.date} · ${visit.arrival}–${visit.departure}`)}
          ${detailRow("Purpose", visit.purpose)}
          ${detailRow("Person to visit", visit.person)}
          ${detailRow("Accompanying visitors", visit.companions?.length ? visit.companions.join(", ") : "None")}
        </div>
      </section>
      <aside class="stack">
        <section class="card review-guidance"><i data-lucide="shield-check"></i><h3>Identity check</h3><ul><li>Ask for the registered identification type.</li><li>Confirm the name and visible ID details.</li><li>Ensure the visit date and purpose match.</li></ul></section>
        <section class="card"><div class="detail-list">${detailRow("Vehicle declared", vehicle ? "Yes" : "No")}${detailRow("Destination", visit.destinations.join(", "))}${detailRow("Destination status", statusBadge(visit.destinationStatus || "pending"))}</div></section>
      </aside>
    </div>
    <div class="flow-actions"><a class="btn btn-secondary" href="#/security/verify"><i data-lucide="arrow-left"></i> Back</a>${qrExpired ? "" : `<a class="btn btn-primary" href="#${next}">Visitor Details Match <i data-lucide="arrow-right"></i></a>`}</div>`;
}

export function vehicleVerificationPage(data, ref) {
  const visit = findVisit(data, ref);
  if (!visit) return notFound(ref);
  const vehicle = vehicleFor(data, visit);
  if (!vehicle) return `${heading("No vehicle registered", "This visit does not include a vehicle.")}
    ${flowSteps(2, false)}<section class="card empty"><i data-lucide="car-off"></i><h2>Proceed without vehicle verification</h2><p>The visitor indicated they will arrive without a vehicle.</p><a class="btn btn-primary" href="#/security/destination?ref=${encodeURIComponent(ref)}">Continue to Destination</a></section>`;
  const visitor = visitorFor(data, visit);
  return `${heading("Verify vehicle information", "Compare the registered vehicle details with the vehicle at the gate.")}
    ${flowSteps(2, true)}
    <div class="security-review-grid">
      <section class="card vehicle-review">
        <div class="vehicle-plate"><small>Registered plate</small><strong>${vehicle.plate}</strong></div>
        <div class="review-details">
          ${detailRow("Vehicle type", vehicle.type)}
          ${detailRow("Make / model", vehicle.model)}
          ${detailRow("Color", vehicle.color)}
          ${detailRow("Registered visitor", visitor.name)}
          ${detailRow("Visit reference", visit.ref)}
        </div>
      </section>
      <aside class="card review-guidance"><i data-lucide="car-front"></i><h3>Vehicle check</h3><ul><li>Match the plate number exactly.</li><li>Confirm the type, model, and color.</li><li>Follow campus inspection procedures before entry.</li></ul><div class="notice">A vehicle mismatch should be resolved before the entry decision is recorded.</div></aside>
    </div>
    <div class="flow-actions"><a class="btn btn-secondary" href="#/security/visitor?ref=${encodeURIComponent(ref)}"><i data-lucide="arrow-left"></i> Back</a><a class="btn btn-primary" href="#/security/destination?ref=${encodeURIComponent(ref)}">Vehicle Details Match <i data-lucide="arrow-right"></i></a></div>`;
}

export function destinationConfirmationPage(data, ref) {
  const visit = findVisit(data, ref);
  if (!visit) return notFound(ref);
  const visitor = visitorFor(data, visit);
  const vehicle = vehicleFor(data, visit);
  const status = visit.destinationStatus || "pending";
  return `${heading("Destination confirmation", "Review the receiving office and make the final gate decision.")}
    ${flowSteps(vehicle ? 3 : 2, Boolean(vehicle))}
    <div class="security-review-grid">
      <section class="card destination-review">
        <div class="destination-icon"><i data-lucide="building-2"></i></div>
        <div><div class="eyebrow">Receiving office</div><h2>${visit.destinations.join(", ")}</h2><p>${visit.person}</p></div>
        <div class="destination-status-panel ${status}"><span>Destination status</span>${statusBadge(status)}<small>${status === "confirmed" ? "The receiving office has confirmed this visit." : status === "unavailable" ? "The receiving office is unavailable." : "Confirmation is still pending from the receiving office."}</small></div>
        <div class="review-details">${detailRow("Visitor", visitor.name)}${detailRow("Purpose", visit.purpose)}${detailRow("Schedule", `${visit.date} · ${visit.arrival}–${visit.departure}`)}${detailRow("Vehicle", vehicle ? `${vehicle.model} · ${vehicle.plate}` : "None")}</div>
      </section>
      <aside class="stack">
        <section class="card review-guidance"><i data-lucide="clipboard-check"></i><h3>Final gate check</h3><ul><li>Identity information has been reviewed.</li><li>${vehicle ? "Vehicle information has been reviewed." : "No vehicle was declared for this visit."}</li><li>Use the destination status as part of the final decision.</li></ul></section>
        ${status === "pending" ? `<div class="notice">Destination confirmation is pending. Follow the security office procedure before allowing entry.</div>` : ""}
      </aside>
    </div>
    <div class="flow-actions decision-actions">
      <a class="btn btn-secondary" href="#/security/${vehicle ? "vehicle" : "visitor"}?ref=${encodeURIComponent(ref)}"><i data-lucide="arrow-left"></i> Back</a>
      ${["pending", "scheduled"].includes(visit.status) ? `<button class="btn btn-danger" data-action="visit-status" data-ref="${visit.ref}" data-status="denied"><i data-lucide="x"></i> Deny Entry</button><button class="btn btn-success" data-action="visit-status" data-ref="${visit.ref}" data-status="inside"><i data-lucide="check"></i> Allow Entry</button>` : `<a class="btn btn-primary" href="#/security/visitors">Return to Monitoring</a>`}
    </div>`;
}

export function checkoutPage(data, foundRef = "") {
  const inside = data.visits.filter(visit => visit.status === "inside");
  const visit = foundRef ? findVisit(data, foundRef) : null;
  const visitor = visit && visitorFor(data, visit);
  return `${heading("Visitor exit and check-out", "Confirm a visitor's departure and close their active campus visit.")}
    <section class="card checkout-search"><form id="checkout-lookup-form" class="toolbar"><div class="search-field"><i data-lucide="search"></i><input name="reference" placeholder="Enter visit reference" value="${foundRef}" required /></div><button class="btn btn-primary">Find Active Visit</button></form>
      ${foundRef && (!visit || visit.status !== "inside") ? `<div class="notice notice-danger">This reference does not have an active visit to check out.</div>` : ""}
      ${visit?.status === "inside" ? `<div class="checkout-result"><div class="review-identity"><span class="avatar review-avatar">${initials(visitor.name)}</span><div><h2>${visitor.name}</h2><p>${visit.ref} · ${visit.destinations.join(", ")}</p></div>${statusBadge(visit.status)}</div><div class="review-details">${detailRow("Entry time", visit.entryTime)}${detailRow("Expected departure", visit.departure)}${detailRow("Vehicle", vehicleFor(data, visit)?.plate || "None")}</div><button class="btn btn-primary btn-block" data-action="visit-status" data-ref="${visit.ref}" data-status="completed"><i data-lucide="log-out"></i> Confirm Visitor Exit</button></div>` : ""}
    </section>
    <section class="card"><div class="card-header"><div><h2>Visitors currently inside</h2><p class="card-subtitle">${inside.length} active visit${inside.length === 1 ? "" : "s"}</p></div></div>${inside.length ? `<div class="checkout-list">${inside.map(item => { const person = visitorFor(data, item); return `<a href="#/security/checkout?ref=${encodeURIComponent(item.ref)}"><span class="avatar">${initials(person.name)}</span><div><strong>${person.name}</strong><small>${item.ref} · Entered ${item.entryTime || "time not recorded"}</small></div><i data-lucide="chevron-right"></i></a>`; }).join("")}</div>` : `<div class="empty"><i data-lucide="circle-check"></i><p>No visitors are currently marked inside.</p></div>`}</section>`;
}

export function visitorMonitoringPage(data) {
  return `${heading("Visitor monitoring", "Search, filter, and review all visitor entry and exit records.", `<a href="#/security/verify" class="btn btn-primary"><i data-lucide="scan-line"></i> Verify Visitor</a>`)}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="record-search" placeholder="Search by visitor or reference" /></div><select id="status-filter" style="max-width:180px"><option value="">All statuses</option><option>pending</option><option>scheduled</option><option>inside</option><option>completed</option><option>denied</option></select><input id="date-filter" type="date" style="max-width:170px" /></div>
      <div id="records-table">${visitTable(data, data.visits, true)}</div>
    </section>`;
}

export function vehicleMonitoringPage(data) {
  const rows = data.visits.filter(visit => visit.vehicleId).map(visit => ({ visit, vehicle: vehicleFor(data, visit), visitor: visitorFor(data, visit) }));
  return `${heading("Vehicle monitoring", "Review registered vehicles and their current campus access status.")}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="vehicle-search" placeholder="Search plate, model, visitor, or reference" /></div><select id="vehicle-status-filter" style="max-width:180px"><option value="">All statuses</option><option>pending</option><option>scheduled</option><option>inside</option><option>completed</option><option>denied</option></select></div>
      <div id="vehicle-records-table" class="table-wrap"><table><thead><tr><th>Plate</th><th>Vehicle</th><th>Visitor</th><th>Visit reference</th><th>Entry / Exit</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(({ visit, vehicle, visitor }) => `<tr data-search="${vehicle.plate.toLowerCase()} ${vehicle.model.toLowerCase()} ${visitor.name.toLowerCase()} ${visit.ref.toLowerCase()}" data-status="${visit.status}"><td><strong>${vehicle.plate}</strong></td><td>${vehicle.color} ${vehicle.model}<br><small class="muted">${vehicle.type}</small></td><td>${visitor.name}</td><td>${visit.ref}</td><td>${visit.entryTime || "—"} / ${visit.exitTime || "—"}</td><td>${statusBadge(visit.status)}</td><td><a class="btn btn-secondary btn-sm" href="#/security/vehicle?ref=${encodeURIComponent(visit.ref)}">Review</a></td></tr>`).join("")}</tbody></table></div>
    </section>`;
}

export const recordsPage = visitorMonitoringPage;

export function visitTable(data, visits, detailed = false) {
  if (!visits.length) return `<div class="empty"><i data-lucide="inbox"></i><p>No visitor records match these filters.</p></div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Visitor</th><th>Reference</th><th>Destination</th><th>Date</th>${detailed ? "<th>Entry / Exit</th>" : ""}<th>Status</th><th></th></tr></thead><tbody>
    ${visits.map(v => { const person = visitorFor(data, v); return `<tr data-search="${person.name.toLowerCase()} ${v.ref.toLowerCase()}" data-status="${v.status}" data-date="${v.date}"><td><div class="person"><span class="avatar">${initials(person.name)}</span><strong>${person.name}</strong></div></td><td>${v.ref}</td><td>${v.destinations[0]}</td><td>${v.date}</td>${detailed ? `<td>${v.entryTime || "—"} / ${v.exitTime || "—"}</td>` : ""}<td>${statusBadge(v.status)}</td><td><a class="btn btn-secondary btn-sm" href="#/security/visitor?ref=${encodeURIComponent(v.ref)}">View</a></td></tr>`; }).join("")}
  </tbody></table></div>`;
}

export const heading = (title, text, action = "") => `<div class="page-heading"><div><div class="eyebrow">UNC Campus Access</div><h1>${title}</h1><p>${text}</p></div>${action}</div>`;
export const stat = (label, value, icon) => `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon"><i data-lucide="${icon}"></i></span></div><div class="stat-value">${value}</div><div class="stat-note">Current local records</div></article>`;
