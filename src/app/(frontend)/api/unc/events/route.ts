import config from '@payload-config'
import { getPayload } from 'payload'
import { eventCode, publicEvent, readJson, validateEventInput } from '@/lib/unc-events'

export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getPayload({ config })
  const [events, attendees] = await Promise.all([
    payload.find({
      collection: 'events',
      depth: 0,
      limit: 500,
      sort: 'date',
      overrideAccess: false,
      context: { uncScope: 'events:manage' },
    }),
    payload.find({
      collection: 'event-attendees',
      depth: 0,
      limit: 2000,
      sort: '-checkedInAt',
      overrideAccess: false,
      context: { uncScope: 'events:manage' },
    }),
  ])

  const attendeesByEvent = new Map<string, unknown[]>()
  for (const attendee of attendees.docs) {
    const relationship =
      typeof attendee.event === 'object' && attendee.event ? attendee.event.id : attendee.event
    const key = String(relationship)
    const list = attendeesByEvent.get(key) ?? []
    list.push({
      id: attendee.id,
      fullName: attendee.fullName,
      phone: attendee.phone,
      email: attendee.email ?? '',
      attendeeType: attendee.attendeeType,
      checkedInAt: attendee.checkedInAt,
    })
    attendeesByEvent.set(key, list)
  }

  return Response.json({
    events: events.docs.map((event) => ({
      ...publicEvent(event as unknown as Record<string, unknown>),
      attendees: attendeesByEvent.get(String(event.id)) ?? [],
    })),
  })
}

export async function POST(request: Request) {
  const body = await readJson(request)
  if (!body.ok) return Response.json(body, { status: 400 })
  const validated = validateEventInput(body.data)
  if (!validated.ok) return Response.json(validated, { status: 422 })

  const payload = await getPayload({ config })
  const event = await payload.create({
    collection: 'events',
    data: {
      eventCode: eventCode(),
      ...validated.data,
      status: 'scheduled',
    },
    depth: 0,
    overrideAccess: false,
    context: { uncScope: 'events:manage' },
  })

  return Response.json(
    { ok: true, event: { ...publicEvent(event as unknown as Record<string, unknown>), attendees: [] } },
    { status: 201 },
  )
}

export async function DELETE(request: Request) {
  const code = new URL(request.url).searchParams.get('eventCode')?.trim()
  if (!code) return Response.json({ ok: false, error: 'Event code is required.' }, { status: 400 })

  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'events',
    where: { eventCode: { equals: code } },
    depth: 0,
    limit: 1,
    overrideAccess: false,
    context: { uncScope: 'events:manage' },
  })
  const event = result.docs[0]
  if (!event) return Response.json({ ok: false, error: 'Event not found.' }, { status: 404 })

  await payload.delete({
    collection: 'events',
    id: event.id,
    overrideAccess: false,
    context: { uncScope: 'events:manage' },
  })
  return Response.json({ ok: true })
}
