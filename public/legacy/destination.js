import { visitorFor, vehicleFor } from "./storage.js";
import { heading, stat } from "./security.js";

const OFFICE = "Registrar's Office";
const badge = status => `<span class="badge badge-${status}">${status}</span>`;
const initials = name => name.split(" ").map(part => part[0]).slice(0, 2).join("");
const officeVisits = data => data.visits.filter(visit => visit.destinations.includes(OFFICE));
const findVisit = (data, ref) => officeVisits(data).find(visit => visit.ref.toLowerCase() === ref.toLowerCase());
const detailRow = (label, value) => `<div class="detail-row"><span>${label}</span><strong>${value || "—"}</strong></div>`;

export function destinationDashboard(data) {
  const relevant = officeVisits(data);
  const today = new Date().toISOString().slice(0, 10);
  const todaysVisits = relevant.filter(visit => visit.date === today);
  const arrivals = relevant.filter(visit => visit.destinationStatus === "confirmed").slice(0, 5);
  return `${heading("Destination dashboard", `Expected visitors and arrivals for ${OFFICE}.`, `<a class="btn btn-primary" href="#/destination/scan"><i data-lucide="scan-line"></i> Scan Visitor Pass</a>`)}
    <div class="stats-grid destination-stats">
      ${stat("Expected today", todaysVisits.length, "calendar-days")}
      ${stat("Pending confirmation", relevant.filter(v => v.destinationStatus === "pending").length, "clock-3")}
      ${stat("Arrivals confirmed", relevant.filter(v => v.destinationStatus === "confirmed").length, "badge-check")}
      ${stat("Currently on campus", relevant.filter(v => v.status === "inside").length, "map-pin")}
    </div>
    <div class="destination-quick-grid">
      <a href="#/destination/scan" class="security-quick-card"><span><i data-lucide="scan-line"></i></span><div><strong>Scan visitor QR</strong><small>Find an expected visitor using their pass</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/destination/visitors" class="security-quick-card"><span><i data-lucide="users"></i></span><div><strong>Review expected visitors</strong><small>View pending, arrived, and completed visits</small></div><i data-lucide="arrow-right"></i></a>
    </div>
    <section class="card">
      <div class="card-header"><div><h2>Recent arrivals</h2><p class="card-subtitle">Visitors confirmed at ${OFFICE}</p></div><a href="#/destination/visitors" class="btn btn-secondary btn-sm">View all</a></div>
      ${arrivals.length ? `<div class="table-wrap"><table><thead><tr><th>Visitor</th><th>Purpose</th><th>Gate entry</th><th>Office arrival</th><th>Status</th><th></th></tr></thead><tbody>${arrivals.map(visit => { const person = visitorFor(data, visit); return `<tr><td><div class="person"><span class="avatar">${initials(person.name)}</span><strong>${person.name}</strong></div></td><td>${visit.purpose}</td><td>${visit.entryTime || "—"}</td><td>${visit.destinationTime || "Confirmed"}</td><td>${badge(visit.destinationStatus)}</td><td><a class="btn btn-secondary btn-sm" href="#/destination/visitor?ref=${encodeURIComponent(visit.ref)}">View</a></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty"><i data-lucide="users"></i><p>No destination arrivals have been confirmed yet.</p></div>`}
    </section>`;
}

export function destinationScanPage(data, foundRef = "") {
  const visit = foundRef ? findVisit(data, foundRef) : null;
  const person = visit && visitorFor(data, visit);
  return `${heading("Scan visitor QR code", "Scan an expected visitor's pass or enter their reference manually.")}
    <div class="grid-2">
      <section class="card">
        <div class="card-header"><div><h2>QR pass scanner</h2><p class="card-subtitle">Use the device camera or select a QR image.</p></div></div>
        <div class="pass-scan-card">
          <div id="destination-qr-reader" class="pass-qr-reader" aria-label="Destination QR scanner"></div>
          <div id="destination-scan-placeholder" class="scan-placeholder"><i data-lucide="scan-line"></i><strong>Ready to scan</strong><small>Position the visitor QR code inside the camera frame.</small></div>
          <div class="scan-actions">
            <button class="btn btn-primary" data-action="start-destination-scanner"><i data-lucide="camera"></i> Start Camera</button>
            <button class="btn btn-secondary" data-action="stop-destination-scanner" hidden><i data-lucide="camera-off"></i> Stop Camera</button>
            <label class="btn btn-secondary file-button"><i data-lucide="image-up"></i> Upload QR Image<input id="destination-qr-file" type="file" accept="image/*" /></label>
          </div>
          <p id="destination-scan-status" class="scan-status" aria-live="polite">Only visitors expected by ${OFFICE} can be opened here.</p>
        </div>
      </section>
      <section class="card">
        <div class="card-header"><div><h2>Reference lookup</h2><p class="card-subtitle">Enter the reference printed below the QR code.</p></div></div>
        <form id="destination-lookup-form" class="toolbar"><div class="search-field"><i data-lucide="search"></i><input name="reference" placeholder="e.g. UNC-2025-1048" value="${foundRef}" required /></div><button class="btn btn-primary">Find Visitor</button></form>
        ${foundRef && !visit ? `<div class="notice notice-danger">No visitor expected by this office matches that reference.</div>` : ""}
        ${visit ? `<div class="lookup-result destination-lookup-result"><div class="review-identity"><span class="avatar review-avatar">${initials(person.name)}</span><div><h2>${person.name}</h2><p>${visit.ref}</p></div>${badge(visit.destinationStatus)}</div><div class="detail-list">${detailRow("Purpose", visit.purpose)}${detailRow("Visit schedule", `${visit.date} · ${visit.arrival}–${visit.departure}`)}${detailRow("Gate status", badge(visit.status))}</div><a class="btn btn-primary btn-block" href="#/destination/visitor?ref=${encodeURIComponent(visit.ref)}"><i data-lucide="user-round-check"></i> View Visitor Information</a></div>` : `<div class="verification-help"><i data-lucide="building-2"></i><h3>${OFFICE}</h3><p>Scanning a valid pass opens the visitor record and arrival timeline before confirmation.</p></div>`}
      </section>
    </div>`;
}

export function destinationVisitorsPage(data) {
  const relevant = officeVisits(data);
  return `${heading("Office visitors", `Monitor all visits scheduled for ${OFFICE}.`, `<a class="btn btn-primary" href="#/destination/scan"><i data-lucide="scan-line"></i> Scan Pass</a>`)}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="destination-visitor-search" placeholder="Search visitor, purpose, or reference" /></div><select id="destination-status-filter" style="max-width:190px"><option value="">All office statuses</option><option value="pending">pending</option><option value="confirmed">confirmed</option><option value="unavailable">unavailable</option></select><input id="destination-date-filter" type="date" style="max-width:170px" /></div>
      <div id="destination-records-table">${destinationTable(data, relevant)}</div>
      <div class="notice">Office arrival confirmation records that the visitor reached the destination. Gate entry and exit remain managed by Security Personnel.</div>
    </section>`;
}

export function destinationVisitorPage(data, ref) {
  const visit = findVisit(data, ref);
  if (!visit) return destinationNotFound(ref);
  const person = visitorFor(data, visit);
  const vehicle = vehicleFor(data, visit);
  const arrived = visit.destinationStatus === "confirmed";
  return `${heading("Visitor information", "Review the visit details and arrival timeline before confirming the destination.")}
    <div class="security-review-grid">
      <section class="card">
        <div class="review-identity"><span class="avatar review-avatar">${initials(person.name)}</span><div><div class="eyebrow">Expected visitor</div><h2>${person.name}</h2><p>${visit.ref}</p></div>${badge(visit.destinationStatus || "pending")}</div>
        <div class="review-details">
          ${detailRow("Purpose", visit.purpose)}
          ${detailRow("Visitor type", person.visitorType === "frequent" ? "Frequent visitor" : "One-time visitor")}
          ${person.visitorType === "frequent" ? detailRow("Frequent visit details", `${person.frequentReason} · ${person.studentRelationship} of ${person.studentName}`) : ""}
          ${detailRow("Destination", visit.destinations.join(", "))}
          ${detailRow("Person to visit", visit.person)}
          ${detailRow("Accompanying visitors", visit.companions?.length ? visit.companions.join(", ") : "None")}
          ${detailRow("Visit date", visit.date)}
          ${detailRow("Expected time", `${visit.arrival}–${visit.departure}`)}
          ${detailRow("QR validity", visit.qrValidFrom && visit.qrValidUntil ? (visit.qrValidityType === "frequent" ? `${visit.qrValidFrom} to ${visit.qrValidUntil} · 15 days` : `${visit.qrValidFrom} to ${visit.qrValidUntil} · 1–10 hours`) : `${visit.date} · ${visit.arrival}–${visit.departure}`)}
          ${detailRow("Contact number", person.phone)}
          ${detailRow("Gate status", badge(visit.status))}
          ${detailRow("Vehicle", vehicle ? `${vehicle.model} · ${vehicle.plate}` : "None")}
        </div>
      </section>
      <aside class="card">
        <div class="card-header"><h2>Visit timeline</h2></div>
        <ol class="destination-timeline">
          <li class="${visit.entryTime ? "complete" : ""}"><span></span><div><strong>${visit.entryTime || "Not recorded"}</strong><small>Entered campus gate</small></div></li>
          <li class="${arrived ? "complete" : "current"}"><span></span><div><strong>${visit.destinationTime || (arrived ? "Confirmed" : "Awaiting arrival")}</strong><small>Arrived at ${OFFICE}</small></div></li>
          <li><span></span><div><strong>${visit.departure}</strong><small>Expected departure</small></div></li>
        </ol>
      </aside>
    </div>
    <div class="flow-actions"><a class="btn btn-secondary" href="#/destination/visitors"><i data-lucide="arrow-left"></i> Back to Visitors</a>${arrived ? `<button class="btn btn-secondary" data-action="destination-status" data-ref="${visit.ref}" data-status="pending"><i data-lucide="rotate-ccw"></i> Reopen Confirmation</button>` : `<a class="btn btn-primary" href="#/destination/confirm?ref=${encodeURIComponent(visit.ref)}"><i data-lucide="badge-check"></i> Confirm Destination Arrival</a>`}</div>`;
}

export function destinationConfirmationPage(data, ref) {
  const visit = findVisit(data, ref);
  if (!visit) return destinationNotFound(ref);
  const person = visitorFor(data, visit);
  const confirmed = visit.destinationStatus === "confirmed";
  return `${heading(confirmed ? "Arrival confirmed" : "Confirm destination arrival", confirmed ? "The office arrival has been recorded successfully." : "Confirm that the visitor is physically present at the destination.")}
    <section class="card destination-confirm-card">
      <div class="destination-confirm-icon ${confirmed ? "confirmed" : ""}"><i data-lucide="${confirmed ? "check" : "building-2"}"></i></div>
      <div class="eyebrow">${OFFICE}</div>
      <h2>${person.name}</h2>
      <p>${visit.ref} · ${visit.purpose}</p>
      <div class="destination-confirm-summary">${detailRow("Gate status", badge(visit.status))}${detailRow("Expected schedule", `${visit.date} · ${visit.arrival}–${visit.departure}`)}${detailRow("Person to visit", visit.person)}</div>
      ${confirmed ? `<div class="notice destination-success">Arrival confirmed at ${visit.destinationTime || "the recorded time"}.</div><a class="btn btn-primary btn-block" href="#/destination/visitors">Return to Office Visitors</a>` : `<div class="notice">Only confirm after matching this record with the visitor and verifying they have arrived at ${OFFICE}.</div><button class="btn btn-success btn-block" data-action="destination-status" data-ref="${visit.ref}" data-status="confirmed"><i data-lucide="check-circle"></i> Confirm Arrival</button><a class="btn btn-secondary btn-block" href="#/destination/visitor?ref=${encodeURIComponent(visit.ref)}">Cancel</a>`}
    </section>`;
}

function destinationTable(data, visits) {
  if (!visits.length) return `<div class="empty"><i data-lucide="users"></i><p>No office visitors match these filters.</p></div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Visitor</th><th>Purpose</th><th>Schedule</th><th>Gate status</th><th>Office status</th><th></th></tr></thead><tbody>${visits.map(visit => { const person = visitorFor(data, visit); return `<tr data-search="${person.name.toLowerCase()} ${visit.ref.toLowerCase()} ${visit.purpose.toLowerCase()}" data-status="${visit.destinationStatus}" data-date="${visit.date}"><td><div class="person"><span class="avatar">${initials(person.name)}</span><div><strong>${person.name}</strong><br><small class="muted">${visit.ref}</small></div></div></td><td>${visit.purpose}</td><td>${visit.date}<br><small class="muted">${visit.arrival}–${visit.departure}</small></td><td>${badge(visit.status)}</td><td>${badge(visit.destinationStatus)}</td><td><a class="btn btn-secondary btn-sm" href="#/destination/visitor?ref=${encodeURIComponent(visit.ref)}">View</a></td></tr>`; }).join("")}</tbody></table></div>`;
}

function destinationNotFound(ref) {
  return `${heading("Visitor not found", "This office cannot access the requested visit.")}
    <section class="card empty"><i data-lucide="search-x"></i><h2>No matching office visitor</h2><p>There is no ${OFFICE} visit for <strong>${ref || "this reference"}</strong>.</p><a class="btn btn-primary" href="#/destination/scan">Return to Scanner</a></section>`;
}
