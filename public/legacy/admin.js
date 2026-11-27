import { heading, stat } from "./security.js";
import { visitorFor, vehicleFor } from "./storage.js";
import { weeklyBars } from "./charts.js";

const badge = status => `<span class="badge badge-${status}">${status}</span>`;
const initials = name => name.split(" ").map(part => part[0]).slice(0, 2).join("");
const detailRow = (label, value) => `<div class="detail-row"><span>${label}</span><strong>${value || "—"}</strong></div>`;
const latestVisitFor = (data, visitorId) => data.visits.filter(visit => visit.visitorId === visitorId).sort((a, b) => `${b.date}${b.arrival}`.localeCompare(`${a.date}${a.arrival}`))[0];
const visitCountFor = (data, visitorId) => data.visits.filter(visit => visit.visitorId === visitorId).length;

export function adminDashboard(data) {
  const today = new Date().toISOString().slice(0, 10);
  const todayVisits = data.visits.filter(visit => visit.date === today);
  const unresolved = data.visits.filter(visit => ["pending", "scheduled"].includes(visit.status));
  const inside = data.visits.filter(visit => visit.status === "inside");
  const alerts = [
    ...inside.filter(visit => visit.date < today).map(visit => ({ tone: "danger", icon: "triangle-alert", title: "Visit remains open from an earlier date", visit })),
    ...data.visits.filter(visit => visit.destinationStatus === "unavailable").map(visit => ({ tone: "warning", icon: "building-x", title: "Destination marked unavailable", visit })),
    ...data.visits.filter(visit => visit.status === "denied").slice(0, 2).map(visit => ({ tone: "neutral", icon: "shield-x", title: "Denied entry record", visit }))
  ].slice(0, 4);
  return `${heading("Administration dashboard", "Campus-wide oversight for visitors, vehicles, access records, and operations.", `<a href="#/admin/records" class="btn btn-primary"><i data-lucide="clipboard-list"></i> Review Records</a>`)}
    <div class="stats-grid">
      ${stat("Today's visits", todayVisits.length, "calendar-days")}
      ${stat("Currently inside", inside.length, "log-in")}
      ${stat("Awaiting decision", unresolved.length, "clock-3")}
      ${stat("Registered visitors", data.visitors.length, "users")}
      ${stat("Registered vehicles", data.vehicles.length, "car-front")}
    </div>
    <div class="admin-quick-grid">
      <a href="#/admin/visitors" class="security-quick-card"><span><i data-lucide="users"></i></span><div><strong>Visitor directory</strong><small>Profiles and visit frequency</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/admin/vehicles" class="security-quick-card"><span><i data-lucide="car-front"></i></span><div><strong>Vehicle registry</strong><small>Plates and linked visits</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/admin/events" class="security-quick-card"><span><i data-lucide="ticket-check"></i></span><div><strong>Events & attendees</strong><small>Shared event check-in records</small></div><i data-lucide="arrow-right"></i></a>
      <a href="#/admin/reports" class="security-quick-card"><span><i data-lucide="chart-no-axes-combined"></i></span><div><strong>Reports</strong><small>Operational trends and outcomes</small></div><i data-lucide="arrow-right"></i></a>
    </div>
    <div class="grid-main">
      <section class="card"><div class="card-header"><div><h2>Visitor activity</h2><p class="card-subtitle">Visits recorded during the last seven days</p></div><a href="#/admin/reports" class="btn btn-secondary btn-sm">Open reports</a></div><div class="bar-chart">${weeklyBars(data.visits)}</div></section>
      <section class="card"><div class="card-header"><div><h2>Attention needed</h2><p class="card-subtitle">Records requiring administrative review</p></div><span class="badge badge-${alerts.length ? "pending" : "confirmed"}">${alerts.length}</span></div>
        ${alerts.length ? `<div class="admin-alert-list">${alerts.map(alert => { const person = visitorFor(data, alert.visit); return `<a href="#/admin/record?ref=${encodeURIComponent(alert.visit.ref)}" class="${alert.tone}"><span><i data-lucide="${alert.icon}"></i></span><div><strong>${alert.title}</strong><small>${person.name} · ${alert.visit.ref}</small></div><i data-lucide="chevron-right"></i></a>`; }).join("")}</div>` : `<div class="empty compact-empty"><i data-lucide="circle-check"></i><p>No records currently need attention.</p></div>`}
      </section>
    </div>
    <section class="card admin-activity-card"><div class="card-header"><div><h2>Recent audit activity</h2><p class="card-subtitle">Latest access and destination updates</p></div></div><div class="activity-list">${data.activity.slice(0, 6).map(item => `<div class="activity-item"><div class="activity-icon"><i data-lucide="history"></i></div><div><strong>${item.text}</strong><p>${item.detail}</p></div><time>${item.time}</time></div>`).join("")}</div></section>`;
}

export function visitorManagement(data) {
  return `${heading("Visitor directory", "Review registered visitor profiles and their campus visit history.", `<button class="btn btn-secondary" data-action="export-data"><i data-lucide="download"></i> Export Data</button>`)}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="admin-visitor-search" placeholder="Search name, email, phone, or ID type" /></div><select id="admin-visitor-frequency" style="max-width:190px"><option value="">All visitor types</option><option value="frequent">Frequent visitors</option><option value="one-time">One-time visitors</option></select></div>
      <div id="admin-visitor-table" class="table-wrap"><table><thead><tr><th>Visitor</th><th>Type</th><th>Contact</th><th>Identification</th><th>Total visits</th><th>Latest visit</th><th>Latest status</th><th></th></tr></thead><tbody>
        ${data.visitors.map(person => { const latest = latestVisitFor(data, person.id); const count = visitCountFor(data, person.id); const visitorType = person.visitorType || (count > 1 ? "frequent" : "one-time"); return `<tr data-search="${person.name.toLowerCase()} ${person.email.toLowerCase()} ${person.phone.toLowerCase()} ${person.idType.toLowerCase()}" data-frequency="${visitorType}"><td><div class="person"><span class="avatar">${initials(person.name)}</span><div><strong>${person.name}</strong><br><small class="muted">${person.id}</small></div></div></td><td><span class="badge badge-${visitorType === "frequent" ? "confirmed" : "completed"}">${visitorType === "frequent" ? "Frequent" : "One-time"}</span></td><td>${person.email}<br><small class="muted">${person.phone}</small></td><td>${person.idType}<br><small class="muted">${person.idNumber}</small></td><td><strong>${count}</strong></td><td>${latest ? latest.date : "—"}</td><td>${latest ? badge(latest.status) : "—"}</td><td>${latest ? `<a class="btn btn-secondary btn-sm" href="#/admin/record?ref=${encodeURIComponent(latest.ref)}">View latest</a>` : ""}</td></tr>`; }).join("")}
      </tbody></table></div>
    </section>`;
}

export function vehicleManagement(data) {
  const rows = data.vehicles.map(vehicle => {
    const visits = data.visits.filter(visit => visit.vehicleId === vehicle.id).sort((a, b) => `${b.date}${b.arrival}`.localeCompare(`${a.date}${a.arrival}`));
    const latest = visits[0];
    return { vehicle, visits, latest, person: latest && visitorFor(data, latest) };
  });
  return `${heading("Vehicle registry", "Monitor registered vehicles, linked visitors, and access history.", `<button class="btn btn-secondary" data-action="export-records"><i data-lucide="file-down"></i> Export Visit CSV</button>`)}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="admin-vehicle-search" placeholder="Search plate, model, type, color, or visitor" /></div><select id="admin-vehicle-status" style="max-width:190px"><option value="">All latest statuses</option><option>pending</option><option>scheduled</option><option>inside</option><option>completed</option><option>denied</option></select></div>
      <div id="admin-vehicle-table" class="table-wrap"><table><thead><tr><th>Plate</th><th>Vehicle</th><th>Linked visitor</th><th>Visit history</th><th>Latest access</th><th>Status</th><th></th></tr></thead><tbody>
        ${rows.map(({ vehicle, visits, latest, person }) => `<tr data-search="${vehicle.plate.toLowerCase()} ${vehicle.model.toLowerCase()} ${vehicle.type.toLowerCase()} ${vehicle.color.toLowerCase()} ${(person?.name || "").toLowerCase()}" data-status="${latest?.status || ""}"><td><span class="admin-plate">${vehicle.plate}</span><br><small class="muted">${vehicle.id}</small></td><td><strong>${vehicle.color} ${vehicle.model}</strong><br><small class="muted">${vehicle.type}</small></td><td>${person?.name || "—"}</td><td>${visits.length} visit${visits.length === 1 ? "" : "s"}</td><td>${latest ? latest.date : "—"}</td><td>${latest ? badge(latest.status) : "—"}</td><td>${latest ? `<a class="btn btn-secondary btn-sm" href="#/admin/record?ref=${encodeURIComponent(latest.ref)}">View record</a>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
    </section>`;
}

export function recordsPage(data) {
  return `${heading("Access records", "Search and audit every visit from registration through campus exit.", `<button class="btn btn-secondary" data-action="export-records"><i data-lucide="file-down"></i> Export CSV</button>`)}
    <section class="card">
      <div class="toolbar"><div class="search-field"><i data-lucide="search"></i><input id="admin-record-search" placeholder="Search visitor, reference, destination, or purpose" /></div><select id="admin-record-status" style="max-width:170px"><option value="">All statuses</option><option>pending</option><option>scheduled</option><option>inside</option><option>completed</option><option>denied</option></select><select id="admin-record-destination" style="max-width:210px"><option value="">All destinations</option>${data.offices.map(office => `<option value="${office.name}">${office.name}</option>`).join("")}</select><input id="admin-record-date" type="date" style="max-width:170px" /></div>
      <div id="admin-record-table" class="table-wrap"><table><thead><tr><th>Reference</th><th>Visitor</th><th>Destination</th><th>Schedule</th><th>Entry / Exit</th><th>Destination</th><th>Status</th><th></th></tr></thead><tbody>
        ${data.visits.map(visit => { const person = visitorFor(data, visit); return `<tr data-search="${person.name.toLowerCase()} ${visit.ref.toLowerCase()} ${visit.destinations.join(" ").toLowerCase()} ${visit.purpose.toLowerCase()}" data-status="${visit.status}" data-destination="${visit.destinations.join("|")}" data-date="${visit.date}"><td><strong>${visit.ref}</strong></td><td>${person.name}</td><td>${visit.destinations[0]}</td><td>${visit.date}<br><small class="muted">${visit.arrival}–${visit.departure}</small></td><td>${visit.entryTime || "—"} / ${visit.exitTime || "—"}</td><td>${badge(visit.destinationStatus || "pending")}</td><td>${badge(visit.status)}</td><td><a class="btn btn-secondary btn-sm" href="#/admin/record?ref=${encodeURIComponent(visit.ref)}">Audit</a></td></tr>`; }).join("")}
      </tbody></table></div>
    </section>`;
}

export function recordDetailPage(data, ref) {
  const visit = data.visits.find(item => item.ref.toLowerCase() === ref.toLowerCase());
  if (!visit) return `${heading("Record not found", "The requested access record does not exist.")}<section class="card empty"><i data-lucide="search-x"></i><p>No record matches <strong>${ref || "this reference"}</strong>.</p><a href="#/admin/records" class="btn btn-primary">Return to Records</a></section>`;
  const person = visitorFor(data, visit);
  const vehicle = vehicleFor(data, visit);
  const relatedActivity = data.activity.filter(item => item.detail.includes(visit.ref));
  return `${heading("Access record detail", "Review the complete visitor, destination, vehicle, and status trail.", `<a href="#/admin/records" class="btn btn-secondary"><i data-lucide="arrow-left"></i> All Records</a>`)}
    <div class="record-title-card card"><div class="review-identity"><span class="avatar review-avatar">${initials(person.name)}</span><div><div class="eyebrow">Visit reference</div><h2>${visit.ref}</h2><p>${person.name}</p></div>${badge(visit.status)}</div><div class="record-status-strip"><div><span>Gate verification</span><strong>${visit.verified ? "Verified" : "Not verified"}</strong></div><div><span>Destination</span><strong>${visit.destinationStatus || "pending"}</strong></div><div><span>Entry</span><strong>${visit.entryTime || "Not recorded"}</strong></div><div><span>Exit</span><strong>${visit.exitTime || "Not recorded"}</strong></div></div></div>
    <div class="grid-2 admin-record-grid">
      <section class="card"><div class="card-header"><h2>Visitor and visit</h2></div><div class="detail-list">${detailRow("Visitor", person.name)}${detailRow("Visitor type", person.visitorType === "frequent" ? "Frequent visitor" : "One-time visitor")}${person.visitorType === "frequent" ? detailRow("Frequent visit details", `${person.frequentReason} · ${person.studentRelationship} of ${person.studentName}`) : ""}${detailRow("Email", person.email)}${detailRow("Phone", person.phone)}${detailRow("Identification", `${person.idType} · ${person.idNumber}`)}${detailRow("Purpose", visit.purpose)}${detailRow("Destination", visit.destinations.join(", "))}${detailRow("Person to visit", visit.person)}${detailRow("Accompanying visitors", visit.companions?.length ? visit.companions.join(", ") : "None")}${detailRow("Schedule", `${visit.date} · ${visit.arrival}–${visit.departure}`)}${detailRow("QR validity", visit.qrValidFrom && visit.qrValidUntil ? (visit.qrValidityType === "frequent" ? `${visit.qrValidFrom} to ${visit.qrValidUntil} · 15 days` : `${visit.qrValidFrom} to ${visit.qrValidUntil} · 1–10 hours`) : `${visit.date} · ${visit.arrival}–${visit.departure}`)}</div></section>
      <section class="card"><div class="card-header"><h2>Vehicle and access</h2></div><div class="detail-list">${detailRow("Vehicle", vehicle ? `${vehicle.color} ${vehicle.model}` : "None")}${detailRow("Plate", vehicle?.plate || "—")}${detailRow("Vehicle type", vehicle?.type || "—")}${detailRow("Gate status", badge(visit.status))}${detailRow("Destination status", badge(visit.destinationStatus || "pending"))}${detailRow("Entry time", visit.entryTime)}${detailRow("Destination arrival", visit.destinationTime)}${detailRow("Exit time", visit.exitTime)}</div></section>
    </div>
    <section class="card admin-audit-card"><div class="card-header"><div><h2>Audit trail</h2><p class="card-subtitle">Recorded actions associated with this visit</p></div></div>${relatedActivity.length ? `<div class="activity-list">${relatedActivity.map(item => `<div class="activity-item"><div class="activity-icon"><i data-lucide="history"></i></div><div><strong>${item.text}</strong><p>${item.detail}</p></div><time>${item.time}</time></div>`).join("")}</div>` : `<div class="empty compact-empty"><i data-lucide="history"></i><p>No activity entries are linked to this record yet.</p></div>`}</section>`;
}

export function reportsPage(data) {
  const today = new Date().toISOString().slice(0, 10);
  const complete = data.visits.filter(visit => visit.status === "completed").length;
  const denied = data.visits.filter(visit => visit.status === "denied").length;
  const vehicleVisits = data.visits.filter(visit => visit.vehicleId).length;
  const destinations = data.offices.map(office => ({ name: office.name, count: data.visits.filter(visit => visit.destinations.includes(office.name)).length })).sort((a, b) => b.count - a.count);
  const maxDestination = Math.max(...destinations.map(item => item.count), 1);
  return `${heading("Reports and analytics", "Operational summaries generated from current visitor and access records.", `<div class="actions"><button class="btn btn-secondary" data-action="export-records"><i data-lucide="file-down"></i> Export CSV</button><button class="btn btn-primary" data-action="print-report"><i data-lucide="printer"></i> Print Report</button></div>`)}
    <div class="stats-grid">
      ${stat("Today's visits", data.visits.filter(v => v.date === today).length, "calendar")}
      ${stat("Total visits", data.visits.length, "chart-no-axes-column")}
      ${stat("Completion rate", `${data.visits.length ? Math.round(complete / data.visits.length * 100) : 0}%`, "circle-check")}
      ${stat("Denied entries", denied, "shield-x")}
      ${stat("Vehicle visit ratio", `${data.visits.length ? Math.round(vehicleVisits / data.visits.length * 100) : 0}%`, "car-front")}
    </div>
    <div class="grid-2">
      <section class="card"><div class="card-header"><div><h2>Seven-day activity</h2><p class="card-subtitle">Recorded visit dates</p></div></div><div class="bar-chart">${weeklyBars(data.visits)}</div></section>
      <section class="card"><div class="card-header"><div><h2>Visit outcomes</h2><p class="card-subtitle">Current status distribution</p></div></div><div class="report-status-list">${["pending", "scheduled", "inside", "completed", "denied"].map(status => { const count = data.visits.filter(visit => visit.status === status).length; const width = data.visits.length ? count / data.visits.length * 100 : 0; return `<div><div><span>${status}</span><strong>${count}</strong></div><span class="report-meter"><i style="width:${width}%"></i></span></div>`; }).join("")}</div></section>
      <section class="card"><div class="card-header"><div><h2>Visits by destination</h2><p class="card-subtitle">Primary authorized offices</p></div></div><div class="report-status-list destination-report">${destinations.map(item => `<div><div><span>${item.name}</span><strong>${item.count}</strong></div><span class="report-meter"><i style="width:${item.count / maxDestination * 100}%"></i></span></div>`).join("")}</div></section>
      <section class="card"><div class="card-header"><div><h2>Operational summary</h2><p class="card-subtitle">Current system coverage</p></div></div><div class="detail-list">${detailRow("Registered visitor profiles", data.visitors.length)}${detailRow("Registered vehicles", data.vehicles.length)}${detailRow("Scheduled events", data.events.length)}${detailRow("Authorized offices", data.offices.length)}${detailRow("Security personnel", data.personnel.length)}${detailRow("Destination confirmations", data.visits.filter(v => v.destinationStatus === "confirmed").length)}</div></section>
    </div>`;
}

export function settingsPage(data) {
  const saved = JSON.parse(localStorage.getItem("unc-admin-preferences") || "{}");
  return `${heading("System settings", "Manage local interface preferences, operational directories, and data controls.")}
    <div class="grid-2">
      <section class="card"><div class="card-header"><div><h2>Interface preferences</h2><p class="card-subtitle">Preferences are stored in this browser.</p></div></div><form id="admin-settings-form"><div class="field"><label for="adminDensity">Display density</label><select id="adminDensity" name="density"><option ${saved.density !== "compact" ? "selected" : ""}>Comfortable</option><option ${saved.density === "compact" ? "selected" : ""}>Compact</option></select></div><div class="field" style="margin-top:14px"><label for="adminTimeFormat">Time format</label><select id="adminTimeFormat" name="timeFormat"><option ${saved.timeFormat !== "24-hour" ? "selected" : ""}>12-hour</option><option ${saved.timeFormat === "24-hour" ? "selected" : ""}>24-hour</option></select></div><button class="btn btn-primary" style="margin-top:18px"><i data-lucide="save"></i> Save Preferences</button></form></section>
      <section class="card"><div class="card-header"><div><h2>Data controls</h2><p class="card-subtitle">Export or restore browser-based records.</p></div></div><div class="stack"><button class="btn btn-secondary btn-block" data-action="export-data"><i data-lucide="database-backup"></i> Export Local Data</button><button class="btn btn-secondary btn-block" data-action="export-records"><i data-lucide="file-down"></i> Export Visit CSV</button><button class="btn btn-danger btn-block" data-action="reset-data"><i data-lucide="rotate-ccw"></i> Reset Sample Data</button></div><div class="notice">Resetting removes locally recorded changes and restores the original sample records.</div></section>
      <section class="card admin-directory-card"><div class="card-header"><div><h2>Security personnel</h2><p class="card-subtitle">${data.personnel.length} personnel records</p></div></div><div class="directory-list">${data.personnel.map(person => `<div><span class="avatar">${initials(person.name)}</span><div><strong>${person.name}</strong><small>${person.role} · ${person.post}</small></div>${badge(person.status === "On duty" ? "inside" : "completed")}</div>`).join("")}</div></section>
      <section class="card admin-directory-card"><div class="card-header"><div><h2>Destination offices</h2><p class="card-subtitle">${data.offices.length} authorized offices</p></div></div><div class="directory-list">${data.offices.map(office => `<div><span class="directory-icon"><i data-lucide="building-2"></i></span><div><strong>${office.name}</strong><small>${office.location} · ${office.personnel}</small></div></div>`).join("")}</div></section>
      <section class="card"><div class="card-header"><h2>Role governance</h2></div><div class="detail-list">${detailRow("Visitor", "Register and retrieve own pass")}${detailRow("Security Personnel", "Verify entry, exit, and vehicles")}${detailRow("Destination Office", "Confirm office arrival")}${detailRow("Administrator", "Campus-wide oversight and reporting")}</div><div class="notice">This frontend prototype separates interfaces by role. Production access requires server-side authentication and authorization.</div></section>
      <section class="card"><div class="card-header"><h2>System information</h2></div><div class="detail-list">${detailRow("Institution", "University of Nueva Caceres")}${detailRow("System", "Visitor Management & Vehicle Monitoring")}${detailRow("Storage", "Browser LocalStorage")}${detailRow("QR payload", "Visit reference only")}</div></section>
    </div>`;
}

export function personnelPage(data) {
  return settingsPage(data);
}

export function officesPage(data) {
  return settingsPage(data);
}
