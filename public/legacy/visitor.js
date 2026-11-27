import { visitorFor, vehicleFor } from "./storage.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);

export const roleLandingPage = () => `
  <div class="public-page role-gateway">
    <nav class="public-nav" aria-label="Portal navigation">
      <a class="brand" href="#/">
        <img src="/assets/images/unc-seal.png" alt="University of Nueva Caceres seal" />
        <div><strong>University of Nueva Caceres</strong><span>Visitor Management System</span></div>
      </a>
    </nav>
    <main id="main-content" class="role-gateway-main">
      <div class="role-gateway-intro">
        <div class="eyebrow">UNC Campus Access</div>
        <h1>UNC Visitor Management System</h1>
        <p>Select your role to continue to the correct workspace.</p>
      </div>
      <div class="portal-role-grid">
        <a class="portal-role-card portal-role-visitor" href="#/visitor">
          <span class="portal-role-icon"><i data-lucide="user-round"></i></span>
          <div><strong>Visitor</strong><p>Register a visit, find an existing pass, or view your saved QR pass.</p></div>
          <i class="portal-role-arrow" data-lucide="arrow-right"></i>
        </a>
        <a class="portal-role-card" href="#/login/security">
          <span class="portal-role-icon"><i data-lucide="shield-check"></i></span>
          <div><strong>Security Personnel</strong><p>Verify visitor passes and monitor campus entry and exit.</p></div>
          <i class="portal-role-arrow" data-lucide="arrow-right"></i>
        </a>
        <a class="portal-role-card" href="#/login/destination">
          <span class="portal-role-icon"><i data-lucide="building-2"></i></span>
          <div><strong>Destination Office</strong><p>Review expected visitors and confirm their office arrival.</p></div>
          <i class="portal-role-arrow" data-lucide="arrow-right"></i>
        </a>
        <a class="portal-role-card" href="#/login/admin">
          <span class="portal-role-icon"><i data-lucide="chart-no-axes-combined"></i></span>
          <div><strong>Head of Security / Admin</strong><p>Manage visitor records, personnel, offices, and reports.</p></div>
          <i class="portal-role-arrow" data-lucide="arrow-right"></i>
        </a>
      </div>
      <p class="role-gateway-note"><i data-lucide="lock-keyhole"></i> Staff portals require role-specific sign-in.</p>
    </main>
    <footer class="public-footer">University of Nueva Caceres · Campus Access Portal · Naga City, Camarines Sur</footer>
  </div>
`;

const staffPortals = {
  security: { title: "Security Personnel", icon: "shield-check" },
  destination: { title: "Destination Office", icon: "building-2" },
  admin: { title: "Head of Security / Admin", icon: "chart-no-axes-combined" }
};

export function roleLoginPage(role, hasError = false, accountCreated = false) {
  const portal = staffPortals[role];
  if (!portal) return roleLandingPage();
  return `<div class="public-page login-page">
    <nav class="public-nav"><a class="brand" href="#/"><img src="/assets/images/unc-seal.png" alt="University of Nueva Caceres seal" /><div><strong>University of Nueva Caceres</strong><span>Visitor Management System</span></div></a></nav>
    <main id="main-content" class="login-main">
      <section class="login-card card">
        <div class="login-icon"><i data-lucide="${portal.icon}"></i></div>
        <div class="eyebrow">Authorized staff portal</div>
        <h1>${portal.title} Sign In</h1>
        <p class="muted">Enter the credentials assigned to this role to continue.</p>
        ${accountCreated ? `<div class="notice login-success"><strong>Account created.</strong> Sign in with your new username and password.</div>` : ""}
        ${hasError ? `<div class="notice login-error"><strong>Sign-in failed.</strong> Check the username and password for this portal.</div>` : ""}
        <form id="role-login-form" data-login-role="${role}" novalidate>
          <div class="field"><label for="roleUsername">Username</label><input id="roleUsername" name="username" type="text" required autocomplete="off" placeholder="Enter your username" autofocus /></div>
          <div class="field" style="margin-top:14px"><label for="rolePassword">Password</label><input id="rolePassword" name="password" type="password" required autocomplete="off" placeholder="Enter your password" /></div>
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:20px"><i data-lucide="log-in"></i> Sign In as ${portal.title}</button>
        </form>
        <div class="account-divider"><span>New to this portal?</span></div>
        <a class="btn btn-ghost btn-block" href="#/create-account/${role}"><i data-lucide="user-plus"></i> Create ${portal.title} Account</a>
        <a class="btn btn-secondary btn-block" href="#/" style="margin-top:16px"><i data-lucide="arrow-left"></i> Back to Role Selection</a>
      </section>
    </main>
  </div>`;
}

export function staffAccountPage(role) {
  const portal = staffPortals[role];
  if (!portal) return roleLandingPage();
  return `<div class="public-page login-page">
    <nav class="public-nav"><a class="brand" href="#/"><img src="/assets/images/unc-seal.png" alt="University of Nueva Caceres seal" /><div><strong>University of Nueva Caceres</strong><span>Visitor Management System</span></div></a></nav>
    <main id="main-content" class="login-main">
      <section class="login-card account-card card">
        <div class="login-icon"><i data-lucide="${portal.icon}"></i></div>
        <div class="eyebrow">Frontend prototype account</div>
        <h1>Create ${portal.title} Account</h1>
        <p class="muted">Register credentials for this staff portal.</p>
        <form id="staff-account-form" data-account-role="${role}" novalidate>
          <div class="field"><label for="staffFullName">Full name</label><input id="staffFullName" name="fullName" type="text" required autocomplete="name" placeholder="Enter your full name" autofocus /></div>
          <div class="field" style="margin-top:14px"><label for="staffUsername">Username</label><input id="staffUsername" name="username" type="text" required autocomplete="username" placeholder="Create a username" /></div>
          <div class="field" style="margin-top:14px"><label for="staffPassword">Password</label><input id="staffPassword" name="password" type="password" required minlength="6" autocomplete="new-password" placeholder="At least 6 characters" /></div>
          <div class="field" style="margin-top:14px"><label for="staffConfirmPassword">Confirm password</label><input id="staffConfirmPassword" name="confirmPassword" type="password" required minlength="6" autocomplete="new-password" placeholder="Enter the password again" /></div>
          <div class="notice account-warning"><strong>Prototype only:</strong> This account is stored only in this browser and is not secure production authentication.</div>
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:20px"><i data-lucide="user-plus"></i> Create Account</button>
        </form>
        <a class="btn btn-secondary btn-block" href="#/login/${role}" style="margin-top:16px"><i data-lucide="arrow-left"></i> Back to Sign In</a>
      </section>
    </main>
  </div>`;
}

export const visitorLanding = () => `
  <div class="public-page">
    <nav class="public-nav" aria-label="Public navigation">
      <a class="brand" href="#/visitor">
        <img src="/assets/images/unc-seal.png" alt="University of Nueva Caceres seal" />
        <div><strong>University of Nueva Caceres</strong><span>Visitor Management System</span></div>
      </a>
      <div class="public-nav-actions">
        <a class="btn btn-secondary" href="#/my-pass"><i data-lucide="qr-code"></i> View QR Pass</a>
        <a class="btn btn-ghost" href="#/"><i data-lucide="users"></i> Switch Role</a>
      </div>
    </nav>
    <main id="main-content">
      <section class="hero">
        <div class="hero-inner">
          <div>
            <div class="eyebrow">A safer, more connected campus</div>
            <h1>Campus visits, managed with clarity.</h1>
            <p class="hero-copy">Pre-register your visit, receive a single QR visitor pass, and help university security verify your arrival efficiently.</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="#/register"><i data-lucide="calendar-plus"></i> Register for a Visit</a>
              <a class="btn btn-secondary" href="#/event-register"><i data-lucide="ticket-check"></i> Register for an Event</a>
              <a class="btn btn-secondary" href="#/find-pass"><i data-lucide="search"></i> Find Existing Pass</a>
            </div>
            <div class="trust-row">
              <span><i data-lucide="shield-check"></i> Security-reviewed entry</span>
              <span><i data-lucide="scan-line"></i> One pass per visit</span>
              <span><i data-lucide="accessibility"></i> Manual fallback available</span>
            </div>
          </div>
          <div class="hero-visual" aria-hidden="true">
            <div class="seal-halo"><img src="/assets/images/unc-seal.png" alt="" /></div>
            <div class="floating-card one"><i data-lucide="badge-check"></i> Verified at the gate</div>
            <div class="floating-card two"><i data-lucide="car-front"></i> Vehicle monitoring</div>
          </div>
        </div>
      </section>
      <section class="process-section">
        <div class="section-heading"><div class="eyebrow">Visitor journey</div><h2>A clear process from registration to exit</h2><p class="muted">Your QR pass identifies a visit record. Security personnel always retain responsibility for access decisions.</p></div>
        <div class="process-grid">
          ${[
            ["01", "Pre-register", "Submit your visit, destination, valid identification type, and vehicle details if applicable."],
            ["02", "Receive your pass", "A unique reference and QR pass are created for this visit only."],
            ["03", "Verify at entry", "Present your pass and valid ID. Campus security reviews and decides entry."],
            ["04", "Confirm your exit", "Present the same pass when leaving so the visit can be marked complete."]
          ].map(item => `<article class="process-card"><span class="process-number">${item[0]}</span><h3>${item[1]}</h3><p>${item[2]}</p></article>`).join("")}
        </div>
      </section>
    </main>
    <footer class="public-footer">University of Nueva Caceres · Visitor Portal · Naga City, Camarines Sur</footer>
  </div>
`;

export function registrationPage(data) {
  return `<div class="content">
    <div class="page-heading"><div><div class="eyebrow">Visitor pre-registration</div><h1>Plan your campus visit</h1><p>Fields marked with an asterisk are required.</p></div><a href="#/visitor" class="btn btn-secondary"><i data-lucide="arrow-left"></i> Back to home</a></div>
    <form id="registration-form" class="card" novalidate>
      <div id="registration-step-details" class="registration-step">
        <section class="form-section">
          <div class="form-section-title"><span>1</span><div><h3>Personal information</h3><p>Use information matching the valid ID you will present.</p></div></div>
          <fieldset class="visitor-type-fieldset">
            <legend>Visitor type <span class="required">*</span></legend>
            <div class="visitor-type-grid">
              <label class="visitor-type-option"><input type="radio" name="visitorType" value="one-time" checked /><span><i data-lucide="user-round"></i><strong>One-time visitor</strong><small>For a single appointment, inquiry, transaction, or campus visit.</small></span></label>
              <label class="visitor-type-option"><input type="radio" name="visitorType" value="frequent" /><span><i data-lucide="repeat-2"></i><strong>Frequent visitor</strong><small>For parents or guardians who regularly pick up, drop off, or bring meals to a student.</small></span></label>
            </div>
          </fieldset>
          <div class="form-grid">
            <div class="field"><label for="fullName">Full name <span class="required">*</span></label><input id="fullName" name="fullName" required autocomplete="name" /></div>
            <div class="field"><label for="phone">Contact number <span class="required">*</span></label><input id="phone" name="phone" required inputmode="tel" autocomplete="tel" /></div>
            <div class="field"><label for="email">Email address <span class="required">*</span></label><input id="email" name="email" type="email" required autocomplete="email" /></div>
            <div class="field"><label for="idType">Identification type <span class="required">*</span></label><select id="idType" name="idType" required><option value="">Select an ID type</option><option>PhilID</option><option>Driver's License</option><option>Passport</option><option>Company ID</option><option>Other government ID</option></select></div>
            <div class="field"><label for="idNumber">Identification number <span class="required">*</span></label><input id="idNumber" name="idNumber" required /></div>
          </div>
          <div id="frequent-visitor-fields" class="form-grid frequent-visitor-fields" hidden>
            <div class="field"><label for="frequentReason">Reason for frequent visits <span class="required">*</span></label><select id="frequentReason" name="frequentReason"><option value="">Select a reason</option><option>Student pickup</option><option>Student drop-off</option><option>Meal or school-item delivery</option><option>Regular parent or guardian visit</option><option>Other recurring visit</option></select></div>
            <div class="field"><label for="studentName">Student's full name <span class="required">*</span></label><input id="studentName" name="studentName" type="text" placeholder="Enter the student's full name" /></div>
            <div class="field"><label for="studentRelationship">Relationship to student <span class="required">*</span></label><select id="studentRelationship" name="studentRelationship"><option value="">Select relationship</option><option>Parent</option><option>Guardian</option><option>Authorized caregiver</option><option>Relative</option></select></div>
          </div>
        </section>
        <section class="form-section">
          <div class="form-section-title"><span>2</span><div><h3>Visit information</h3><p>Tell us where you are going and when you expect to arrive.</p></div></div>
          <div class="form-grid">
            <div class="field"><label for="purpose">Purpose of visit <span class="required">*</span></label><input id="purpose" name="purpose" required /></div>
            <div class="field"><label for="destination">Destination office <span class="required">*</span></label><select id="destination" name="destination" required><option value="">Select an office</option>${data.offices.map(o => `<option>${o.name}</option>`).join("")}<option value="Campus Assistance / Destination to be confirmed">I’m not sure — I need assistance</option></select><small id="destination-help" class="muted" hidden>Security personnel can help confirm your destination when you arrive.</small></div>
            <div class="field"><label for="person">Person to visit <span id="person-required" class="required">*</span></label><input id="person" name="person" required /><small id="person-help" class="muted" hidden>Optional when your destination still needs to be confirmed.</small></div>
            <div class="field"><label for="date">Expected date <span class="required">*</span></label><input id="date" name="date" type="date" min="${new Date().toISOString().slice(0,10)}" required /></div>
            <div class="field"><label for="arrival">Expected arrival <span class="required">*</span></label><input id="arrival" name="arrival" type="time" required /></div>
            <div class="field"><label for="departure">Expected departure <span class="required">*</span></label><input id="departure" name="departure" type="time" required /></div>
            <div id="one-time-validity-policy" class="visit-time-policy"><i data-lucide="clock-3"></i><div><strong>One-time QR validity: 1–10 hours only</strong><small>The QR pass is valid only between the registered arrival and departure time on the selected date.</small></div></div>
            <div id="frequent-validity-policy" class="visit-time-policy frequent-validity-policy" hidden><i data-lucide="calendar-range"></i><div><strong>Frequent visitor QR validity: 15 days</strong><small>The QR pass is valid for 15 calendar days beginning on the selected expected date.</small></div></div>
          </div>
        </section>
        <section class="form-section">
          <div class="form-section-title"><span>3</span><div><h3>Accompanying visitors</h3><p>Add the names of anyone who will enter campus with you.</p></div></div>
          <label class="checkbox-row form-checkbox-label"><input id="hasCompanions" name="hasCompanions" type="checkbox" /> I will be accompanied by another visitor</label>
          <div id="companion-fields" class="companion-fields" hidden>
            <div id="companion-list" class="companion-list">
              <div class="companion-row">
                <div class="field"><label>Companion 1 full name <span class="required">*</span></label><input name="companionName" type="text" placeholder="Enter companion's full name" /></div>
                <button class="icon-button companion-remove" type="button" data-action="remove-companion" aria-label="Remove companion" hidden><i data-lucide="trash-2"></i></button>
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" data-action="add-companion"><i data-lucide="user-plus"></i> Add another companion</button>
            <small class="companion-note">You can register up to five accompanying visitors.</small>
          </div>
        </section>
        <div class="form-actions"><a href="#/visitor" class="btn btn-secondary">Cancel</a><button class="btn btn-primary" type="button" data-action="registration-next">Continue <i data-lucide="arrow-right"></i></button></div>
      </div>
      <div id="registration-step-vehicle" class="registration-step" hidden>
        <input id="hasVehicle" name="hasVehicle" type="hidden" value="" />
        <section class="vehicle-question">
          <div class="vehicle-question-icon"><i data-lucide="car-front"></i></div>
          <div class="eyebrow">One last question</div>
          <h2 id="vehicle-question-title" tabindex="-1">Will you bring a vehicle?</h2>
          <p>Registering it now helps campus security verify your arrival more quickly.</p>
          <div id="vehicle-choice-actions" class="vehicle-choice-actions">
            <button class="btn btn-secondary" type="button" data-action="registration-vehicle-no"><i data-lucide="footprints"></i> No, continue without a vehicle</button>
            <button class="btn btn-primary" type="button" data-action="registration-vehicle-yes"><i data-lucide="car-front"></i> Yes, I will bring a vehicle</button>
          </div>
        </section>
        <div id="vehicle-fields" class="form-grid vehicle-fields" hidden>
          <div class="field"><label for="vehicleType">Vehicle type <span class="required">*</span></label><select id="vehicleType" name="vehicleType"><option value="">Select type</option><option>Motorcycle</option><option>Sedan</option><option>SUV</option><option>Van</option><option>Pickup</option><option value="Other">Other / not listed</option></select></div>
          <div id="other-vehicle-type-field" class="field" hidden><label for="vehicleTypeOther">Specify vehicle type <span class="required">*</span></label><input id="vehicleTypeOther" name="vehicleTypeOther" placeholder="e.g. Minibus, tricycle, delivery truck" /></div>
          <div class="field"><label for="plate">Plate number <span class="required">*</span></label><input id="plate" name="plate" /></div>
          <div class="field"><label for="color">Vehicle color <span class="required">*</span></label><input id="color" name="color" /></div>
          <div class="field"><label for="model">Model <span class="required">*</span></label><input id="model" name="model" /></div>
        </div>
        <div class="notice">Submitting this form creates a demonstration visit record in this browser. It is not a secure production registration and does not guarantee campus entry.</div>
        <div class="form-actions registration-vehicle-actions"><button class="btn btn-secondary" type="button" data-action="registration-back"><i data-lucide="arrow-left"></i> Back</button><button id="vehicle-review" class="btn btn-primary" type="button" data-action="registration-review" hidden>Review details <i data-lucide="arrow-right"></i></button></div>
      </div>
      <div id="registration-step-review" class="registration-step" hidden>
        <div class="review-heading">
          <div class="eyebrow">Final review</div>
          <h2 id="registration-review-title" tabindex="-1">Check your details before generating your pass</h2>
          <p>Make sure everything is correct. You can still go back and make changes.</p>
        </div>
        <div class="registration-review-grid">
          <section class="review-summary">
            <div class="review-summary-header"><div><span class="review-summary-number">1</span><h3>Personal information</h3></div><button class="btn btn-ghost btn-sm" type="button" data-action="registration-edit-details"><i data-lucide="pencil"></i> Edit</button></div>
            <div class="detail-list">
              <div class="detail-row"><span>Full name</span><strong id="review-full-name"></strong></div>
              <div class="detail-row"><span>Contact number</span><strong id="review-phone"></strong></div>
              <div class="detail-row"><span>Email</span><strong id="review-email"></strong></div>
              <div class="detail-row"><span>Identification</span><strong id="review-identification"></strong></div>
              <div class="detail-row"><span>Visitor type</span><strong id="review-visitor-type"></strong></div>
              <div class="detail-row"><span>Frequent visit details</span><strong id="review-frequent-details"></strong></div>
            </div>
          </section>
          <section class="review-summary">
            <div class="review-summary-header"><div><span class="review-summary-number">2</span><h3>Visit information</h3></div><button class="btn btn-ghost btn-sm" type="button" data-action="registration-edit-details"><i data-lucide="pencil"></i> Edit</button></div>
            <div class="detail-list">
              <div class="detail-row"><span>Purpose</span><strong id="review-purpose"></strong></div>
              <div class="detail-row"><span>Destination</span><strong id="review-destination"></strong></div>
              <div class="detail-row"><span>Person to visit</span><strong id="review-person"></strong></div>
              <div class="detail-row"><span>Schedule</span><strong id="review-schedule"></strong></div>
              <div class="detail-row"><span>QR validity</span><strong id="review-qr-validity"></strong></div>
            </div>
          </section>
          <section class="review-summary review-summary-wide">
            <div class="review-summary-header"><div><span class="review-summary-number">3</span><h3>Accompanying visitors</h3></div><button class="btn btn-ghost btn-sm" type="button" data-action="registration-edit-details"><i data-lucide="pencil"></i> Edit</button></div>
            <div class="detail-list">
              <div class="detail-row"><span>Companions</span><strong id="review-companions"></strong></div>
            </div>
          </section>
          <section class="review-summary review-summary-wide">
            <div class="review-summary-header"><div><span class="review-summary-number">4</span><h3>Vehicle information</h3></div><button class="btn btn-ghost btn-sm" type="button" data-action="registration-edit-vehicle"><i data-lucide="pencil"></i> Edit</button></div>
            <div id="review-vehicle-details" class="detail-list">
              <div class="detail-row"><span>Vehicle</span><strong id="review-vehicle"></strong></div>
            </div>
          </section>
        </div>
        <div class="notice"><strong>Ready to continue?</strong> Selecting “Confirm and generate pass” creates your registration. Review each item above before proceeding.</div>
        <div class="form-actions registration-review-actions"><button class="btn btn-secondary" type="button" data-action="registration-edit-vehicle"><i data-lucide="arrow-left"></i> Back</button><button class="btn btn-primary" type="submit"><i data-lucide="qr-code"></i> Confirm and generate pass</button></div>
      </div>
    </form>
  </div>`;
}

export function eventRegistrationPage() {
  return `<div class="content">
    <div class="page-heading">
      <div><div class="eyebrow">Campus event registration</div><h1>Register a university event</h1><p>Provide the event information required for campus scheduling and visitor coordination.</p></div>
      <a href="#/visitor" class="btn btn-secondary"><i data-lucide="arrow-left"></i> Back to home</a>
    </div>
    <form id="event-registration-form" class="card" novalidate>
      <section class="form-section">
        <div class="form-section-title"><span>1</span><div><h3>Event information</h3><p>Enter the official details of the university event.</p></div></div>
        <div class="form-grid">
          <div class="field"><label for="eventName">Event name <span class="required">*</span></label><input id="eventName" name="eventName" required placeholder="Enter the official event name" /></div>
          <div class="field"><label for="eventCategory">Event category <span class="required">*</span></label><select id="eventCategory" name="category" required><option value="">Select a category</option><option>Academic</option><option>Admissions</option><option>Alumni</option><option>Conference or Forum</option><option>Cultural</option><option>Sports</option><option>Community Outreach</option><option>Other</option></select></div>
          <div class="field"><label for="eventDate">Event date <span class="required">*</span></label><input id="eventDate" name="date" type="date" min="${new Date().toISOString().slice(0,10)}" required /></div>
          <div class="field"><label for="eventVenue">Venue <span class="required">*</span></label><input id="eventVenue" name="venue" required placeholder="Enter the campus venue" /></div>
          <div class="field"><label for="eventStart">Start time <span class="required">*</span></label><input id="eventStart" name="arrival" type="time" required /></div>
          <div class="field"><label for="eventEnd">End time <span class="required">*</span></label><input id="eventEnd" name="departure" type="time" required /></div>
        </div>
      </section>
      <section class="form-section">
        <div class="form-section-title"><span>2</span><div><h3>Organizer and planning details</h3><p>Provide the responsible office and information needed for event coordination.</p></div></div>
        <div class="form-grid">
          <div class="field"><label for="eventOrganizer">Organizer or department <span class="required">*</span></label><input id="eventOrganizer" name="organizer" required placeholder="Enter the organizing office" /></div>
          <div class="field"><label for="eventOrganizerEmail">Organizer email <span class="required">*</span></label><input id="eventOrganizerEmail" name="organizerEmail" type="email" required placeholder="office@unc.edu.ph" /></div>
          <div class="field"><label for="expectedAttendees">Expected number of attendees <span class="required">*</span></label><input id="expectedAttendees" name="expectedAttendees" type="number" min="1" required placeholder="Enter estimated attendance" /></div>
          <div class="field"><label for="eventAudience">Intended audience <span class="required">*</span></label><select id="eventAudience" name="audience" required><option value="">Select the intended audience</option><option>Students</option><option>Faculty and staff</option><option>Alumni</option><option>Parents and guardians</option><option>Invited external guests</option><option>General public</option><option>Mixed audience</option></select></div>
          <div class="field" style="grid-column:1/-1"><label for="eventDescription">Event purpose and description <span class="required">*</span></label><textarea id="eventDescription" name="description" required placeholder="Describe the purpose and planned activities"></textarea></div>
        </div>
      </section>
      <label class="checkbox-row form-checkbox-label"><input name="agreement" type="checkbox" required /> I confirm that the event information is complete and accurate.</label>
      <div class="notice">This form registers the event itself. Individual event attendees and their vehicles are not registered through this form.</div>
      <div class="form-actions" style="margin-top:20px"><a href="#/visitor" class="btn btn-secondary">Cancel</a><button class="btn btn-primary" type="submit"><i data-lucide="calendar-check"></i> Register Event</button></div>
    </form>
  </div>`;
}

export function eventConfirmationPage(data, eventId) {
  const event = data.events.find(item => item.id === eventId);
  if (!event) return `<div class="content"><div class="card empty"><i data-lucide="calendar-x"></i><h2>Event not found</h2><a class="btn btn-primary" href="#/visitor">Return home</a></div></div>`;
  return `<div class="content">
    <div class="page-heading"><div><div class="eyebrow">Event registered</div><h1>${escapeHtml(event.name)}</h1><p>The event information has been saved successfully.</p></div></div>
    <section class="card" style="max-width:760px;margin:0 auto">
      <div class="card-header"><h2>Event summary</h2><span class="badge badge-scheduled">Scheduled</span></div>
      <div class="detail-list">
        <div class="detail-row"><span>Event ID</span><strong>${event.id}</strong></div>
        <div class="detail-row"><span>Category</span><strong>${escapeHtml(event.category)}</strong></div>
        <div class="detail-row"><span>Schedule</span><strong>${escapeHtml(event.date)} · ${escapeHtml(event.arrival)}–${escapeHtml(event.departure)}</strong></div>
        <div class="detail-row"><span>Venue</span><strong>${escapeHtml(event.venue)}</strong></div>
        <div class="detail-row"><span>Organizer</span><strong>${escapeHtml(event.organizer)}</strong></div>
        <div class="detail-row"><span>Expected attendance</span><strong>${event.expectedAttendees}</strong></div>
        <div class="detail-row"><span>Intended audience</span><strong>${escapeHtml(event.audience)}</strong></div>
      </div>
      <div class="notice"><strong>Event check-in is ready.</strong> The event QR is now available to Security Personnel. Attendees can scan it at the event entrance and complete the short check-in form.</div>
      <div class="form-actions" style="margin-top:20px"><a href="#/visitor" class="btn btn-primary">Return to Home</a></div>
    </section>
  </div>`;
}

export function eventAttendeePage(data, eventId, registered = false) {
  const event = data.events.find(item => item.id === eventId);
  if (!event) return `<div class="content"><div class="card empty"><i data-lucide="calendar-x"></i><h2>Event not found</h2><p>This event QR is invalid or no longer available.</p><a class="btn btn-primary" href="#/visitor">Return home</a></div></div>`;
  return `<div class="public-page login-page">
    <nav class="public-nav"><a class="brand" href="#/visitor"><img src="/assets/images/unc-seal.png" alt="University of Nueva Caceres seal" /><div><strong>University of Nueva Caceres</strong><span>Event Check-In</span></div></a></nav>
    <main id="main-content" class="login-main event-checkin-main">
      <section class="login-card event-checkin-card card">
        <div class="login-icon"><i data-lucide="ticket-check"></i></div>
        <div class="eyebrow">Event attendee check-in</div>
        <h1>${escapeHtml(event.name)}</h1>
        <div class="event-checkin-summary">
          <span><i data-lucide="calendar-days"></i>${escapeHtml(event.date)} · ${escapeHtml(event.arrival)}–${escapeHtml(event.departure)}</span>
          <span><i data-lucide="map-pin"></i>${escapeHtml(event.venue)}</span>
        </div>
        ${registered ? `<div class="event-checkin-success"><i data-lucide="circle-check"></i><div><strong>Check-in complete</strong><p>Your attendance is now available to Security and the event administrator.</p></div></div><div class="notice"><strong>You are all set.</strong> Proceed to the event entrance and present a valid ID if requested.</div><a class="btn btn-secondary btn-block" href="?eventCheckIn=${encodeURIComponent(event.id)}">Register another attendee</a>` : `
        <p class="muted">Complete this short form before proceeding to the event entrance.</p>
        <form id="event-attendee-form" data-event-id="${event.id}" novalidate>
          <div class="field"><label for="attendeeName">Full name <span class="required">*</span></label><input id="attendeeName" name="fullName" required autocomplete="name" /></div>
          <div class="field" style="margin-top:14px"><label for="attendeePhone">Contact number <span class="required">*</span></label><input id="attendeePhone" name="phone" required inputmode="tel" autocomplete="tel" /></div>
          <div class="field" style="margin-top:14px"><label for="attendeeEmail">Email address</label><input id="attendeeEmail" name="email" type="email" autocomplete="email" /></div>
          <div class="field" style="margin-top:14px"><label for="attendeeType">Attendee type <span class="required">*</span></label><select id="attendeeType" name="attendeeType" required><option value="">Select attendee type</option><option>Student</option><option>Parent or guardian</option><option>Faculty or staff</option><option>Alumni</option><option>Invited guest</option><option>General public</option></select></div>
          <label class="checkbox-row form-checkbox-label event-checkin-agreement"><input name="agreement" type="checkbox" required /> I confirm that the information provided is accurate.</label>
          <button class="btn btn-primary btn-block" type="submit"><i data-lucide="check"></i> Complete Event Check-In</button>
        </form>`}
      </section>
    </main>
  </div>`;
}

export function existingPassPage(notFound = "") {
  return `<div class="content">
    <div class="page-heading">
      <div><div class="eyebrow">Visitor pass lookup</div><h1>Find your existing pass</h1><p>Enter the visit reference or email address used during registration.</p></div>
      <a href="#/visitor" class="btn btn-secondary"><i data-lucide="arrow-left"></i> Back to home</a>
    </div>
    <div class="grid-2">
      <section class="card">
        <div class="card-header"><div><h2>Retrieve your registration</h2><p class="muted" style="font-size:11px;margin:6px 0 0">Your reference is shown on the registration confirmation and printed pass.</p></div><span class="stat-icon"><i data-lucide="search"></i></span></div>
        <form id="existing-pass-form" novalidate>
          <div class="field">
            <label for="passLookup">Visit reference or email address <span class="required">*</span></label>
            <input id="passLookup" name="lookup" value="${escapeHtml(notFound)}" placeholder="e.g. UNC-2025-1048 or visitor@email.com" required autocomplete="email" />
          </div>
          ${notFound ? `<div class="notice" style="background:#fdebed;color:#8c1d27;margin-top:14px"><strong>No registration found.</strong> Check the reference or email address and try again. If you do not have access to your pass, present a valid ID to security personnel for manual verification.</div>` : ""}
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:18px"><i data-lucide="search"></i> Find My Pass</button>
        </form>
      </section>
      <section class="card pass-scan-card">
        <div class="card-header"><div><h2>Scan your QR pass</h2><p class="muted" style="font-size:11px;margin:6px 0 0">Use the camera or choose a saved QR image.</p></div><span class="stat-icon"><i data-lucide="scan-line"></i></span></div>
        <div id="pass-qr-reader" class="pass-qr-reader"></div>
        <div id="pass-scan-status" class="scan-status">Camera access starts only after you select “Scan with Camera.”</div>
        <div class="scan-actions">
          <button class="btn btn-primary" type="button" data-action="start-pass-scanner"><i data-lucide="camera"></i> Scan with Camera</button>
          <button class="btn btn-secondary" type="button" data-action="stop-pass-scanner" hidden><i data-lucide="square"></i> Stop Camera</button>
          <label class="btn btn-secondary file-button"><i data-lucide="image-up"></i> Upload QR Image<input id="pass-qr-file" type="file" accept="image/*" /></label>
        </div>
      </section>
    </div>
    <aside class="card" style="margin-top:20px">
        <div class="card-header"><h2>Before you continue</h2></div>
        <div class="activity-list">
          <div class="activity-item"><div class="activity-icon"><i data-lucide="hash"></i></div><div><strong>Use the complete reference</strong><p>References follow a format similar to UNC-2025-1048.</p></div></div>
          <div class="activity-item"><div class="activity-icon"><i data-lucide="mail"></i></div><div><strong>Use your registration email</strong><p>If multiple visits exist, your most recent registration will be opened.</p></div></div>
          <div class="activity-item"><div class="activity-icon"><i data-lucide="badge-check"></i></div><div><strong>Bring valid identification</strong><p>A retrieved pass does not independently authorize campus entry.</p></div></div>
        </div>
        <div class="notice">For sample data, try <strong>UNC-2025-1048</strong> or <strong>maria.santos@example.com</strong>.</div>
    </aside>
  </div>`;
}

export function noSavedPassPage() {
  return `<div class="content">
    <div class="card empty" style="max-width:680px;margin:40px auto">
      <i data-lucide="qr-code"></i>
      <h2>No visitor pass is saved on this device</h2>
      <p>Register for a visit or find an existing pass using your reference number, registration email, or QR code.</p>
      <div class="actions" style="justify-content:center;margin-top:18px">
        <a class="btn btn-primary" href="#/find-pass"><i data-lucide="search"></i> Find Existing Pass</a>
        <a class="btn btn-secondary" href="#/register">Register for a Visit</a>
      </div>
    </div>
  </div>`;
}

export function passPage(data, reference) {
  const visit = data.visits.find(v => v.ref === reference);
  if (!visit) return `<div class="content"><div class="card empty"><i data-lucide="file-question"></i><h2>Pass not found</h2><p>Check the reference and try again.</p><a class="btn btn-primary" href="#/visitor">Return home</a></div></div>`;
  const visitor = visitorFor(data, visit);
  const vehicle = vehicleFor(data, visit);
  const qrValidity = visit.qrValidFrom && visit.qrValidUntil
    ? (visit.qrValidityType === "frequent" ? `${visit.qrValidFrom} to ${visit.qrValidUntil} · 15 days` : `${visit.qrValidFrom} to ${visit.qrValidUntil} · 1–10 hours`)
    : `${visit.date} · ${visit.arrival}–${visit.departure}`;
  return `<div class="content">
    <div class="page-heading"><div><div class="eyebrow">Registration complete</div><h1>Your visitor pass is ready</h1><p>Save or print this pass and bring a valid ID.</p></div></div>
    <article class="pass">
      <header class="pass-header"><img src="/assets/images/unc-seal.png" alt="UNC seal" /><div><h2>University of Nueva Caceres</h2><p>Campus Visitor Pass · Academic Prototype</p></div></header>
      <div class="pass-body">
        <div><div id="qr-code" class="qr-box"></div><div class="pass-reference">${visit.ref}</div></div>
        <div class="detail-list">
          <div class="detail-row"><span>Visitor</span><strong>${visitor.name}</strong></div>
          <div class="detail-row"><span>Visitor type</span><strong>${visitor.visitorType === "frequent" ? "Frequent visitor" : "One-time visitor"}</strong></div>
          ${visitor.visitorType === "frequent" ? `<div class="detail-row"><span>Frequent visit details</span><strong>${escapeHtml(visitor.frequentReason)} · ${escapeHtml(visitor.studentRelationship)} of ${escapeHtml(visitor.studentName)}</strong></div>` : ""}
          <div class="detail-row"><span>Visit date</span><strong>${visit.date} · ${visit.arrival}</strong></div>
          <div class="detail-row"><span>QR validity</span><strong>${qrValidity}</strong></div>
          <div class="detail-row"><span>Destination</span><strong>${visit.destinations.join(", ")}</strong></div>
          <div class="detail-row"><span>Purpose</span><strong>${visit.purpose}</strong></div>
          <div class="detail-row"><span>Companions</span><strong>${visit.companions?.length ? visit.companions.map(escapeHtml).join(", ") : "None registered"}</strong></div>
          <div class="detail-row"><span>Vehicle</span><strong>${vehicle ? `${vehicle.model} · ${vehicle.plate}` : "None registered"}</strong></div>
          <div class="detail-row"><span>Status</span><strong><span class="badge badge-${visit.status}">${visit.status}</span></strong></div>
          <div class="notice"><strong>Important:</strong> This QR contains only your visit reference. It does not independently authorize entry. Present it with valid identification to security personnel.</div>
        </div>
      </div>
      <footer class="pass-footer"><a href="#/visitor" class="btn btn-secondary">Done</a><button class="btn btn-primary" data-action="print-pass"><i data-lucide="printer"></i> Print / Save PDF</button></footer>
    </article>
  </div>`;
}
