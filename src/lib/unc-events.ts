type ValidationFailure = {
  ok: false
  error: string
  fields?: Record<string, string>
}

type ValidationSuccess<T> = {
  ok: true
  data: T
}

export type ValidationResult<T> = ValidationFailure | ValidationSuccess<T>

export type EventInput = {
  name: string
  category: string
  date: string
  arrival: string
  departure: string
  venue: string
  organizer: string
  organizerEmail: string
  expectedAttendees: number
  audience: string
  description: string
}

export type AttendeeInput = {
  fullName: string
  phone: string
  email?: string
  attendeeType: AttendeeType
}

const attendeeTypeValues = [
  'Student',
  'Parent or guardian',
  'Faculty or staff',
  'Alumni',
  'Invited guest',
  'General public',
] as const

type AttendeeType = (typeof attendeeTypeValues)[number]

const attendeeTypes = new Set<string>(attendeeTypeValues)

function text(
  value: unknown,
  field: string,
  fields: Record<string, string>,
  maxLength = 200,
) {
  const result = typeof value === 'string' ? value.trim() : ''
  if (!result) fields[field] = 'This field is required.'
  else if (result.length > maxLength) fields[field] = `Use ${maxLength} characters or fewer.`
  return result
}

export function validateEventInput(value: unknown): ValidationResult<EventInput> {
  if (!value || typeof value !== 'object') return { ok: false, error: 'Invalid request body.' }
  const input = value as Record<string, unknown>
  const fields: Record<string, string> = {}
  const name = text(input.name, 'name', fields)
  const category = text(input.category, 'category', fields, 80)
  const date = text(input.date, 'date', fields, 10)
  const arrival = text(input.arrival, 'arrival', fields, 5)
  const departure = text(input.departure, 'departure', fields, 5)
  const venue = text(input.venue, 'venue', fields)
  const organizer = text(input.organizer, 'organizer', fields)
  const organizerEmail = text(input.organizerEmail, 'organizerEmail', fields)
  const audience = text(input.audience, 'audience', fields, 100)
  const description = text(input.description, 'description', fields, 2000)
  const expectedAttendees = Number(input.expectedAttendees)

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fields.date = 'Enter a valid event date.'
  if (!/^\d{2}:\d{2}$/.test(arrival)) fields.arrival = 'Enter a valid start time.'
  if (!/^\d{2}:\d{2}$/.test(departure)) fields.departure = 'Enter a valid end time.'
  if (arrival && departure && arrival >= departure) {
    fields.departure = 'Event end time must be later than its start time.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(organizerEmail)) {
    fields.organizerEmail = 'Enter a valid organizer email.'
  }
  if (!Number.isInteger(expectedAttendees) || expectedAttendees < 1 || expectedAttendees > 100000) {
    fields.expectedAttendees = 'Enter an expected attendance from 1 to 100,000.'
  }

  if (Object.keys(fields).length) {
    return { ok: false, error: 'Please review the event information.', fields }
  }

  return {
    ok: true,
    data: {
      name,
      category,
      date,
      arrival,
      departure,
      venue,
      organizer,
      organizerEmail,
      expectedAttendees,
      audience,
      description,
    },
  }
}

export function validateAttendeeInput(value: unknown): ValidationResult<AttendeeInput> {
  if (!value || typeof value !== 'object') return { ok: false, error: 'Invalid request body.' }
  const input = value as Record<string, unknown>
  const fields: Record<string, string> = {}
  const fullName = text(input.fullName, 'fullName', fields)
  const phone = text(input.phone, 'phone', fields, 40)
  const email = typeof input.email === 'string' ? input.email.trim() : ''
  const attendeeType = text(input.attendeeType, 'attendeeType', fields, 40)

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = 'Enter a valid email address.'
  }
  if (!attendeeTypes.has(attendeeType)) {
    fields.attendeeType = 'Select a valid attendee type.'
  }

  if (Object.keys(fields).length) {
    return { ok: false, error: 'Please review the attendee information.', fields }
  }

  return {
    ok: true,
    data: { fullName, phone, email: email || undefined, attendeeType: attendeeType as AttendeeType },
  }
}

export async function readJson(request: Request): Promise<ValidationResult<unknown>> {
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 20_000) return { ok: false, error: 'Request body is too large.' }
  try {
    return { ok: true, data: await request.json() }
  } catch {
    return { ok: false, error: 'Request body must be valid JSON.' }
  }
}

export function publicEvent(doc: Record<string, unknown>) {
  return {
    id: doc.eventCode,
    name: doc.name,
    category: doc.category,
    date: doc.date,
    arrival: doc.arrival,
    departure: doc.departure,
    venue: doc.venue,
    organizer: doc.organizer,
    expectedAttendees: doc.expectedAttendees,
    audience: doc.audience,
    description: doc.description,
    status: doc.status,
  }
}

export function eventCode() {
  return `EVT-${Date.now().toString(36).toUpperCase()}`
}
