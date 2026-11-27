import config from '@payload-config'
import { getPayload } from 'payload'
import { readJson, validateAttendeeInput } from '@/lib/unc-events'

export const dynamic = 'force-dynamic'

async function findEvent(payload: Awaited<ReturnType<typeof getPayload>>, code: string) {
  const result = await payload.find({
    collection: 'events',
    where: { eventCode: { equals: code } },
    depth: 0,
    limit: 1,
    overrideAccess: false,
    context: { uncScope: 'event:lookup' },
  })
  return result.docs[0]
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventCode: string }> },
) {
  const { eventCode } = await params
  const body = await readJson(request)
  if (!body.ok) return Response.json(body, { status: 400 })
  const validated = validateAttendeeInput(body.data)
  if (!validated.ok) return Response.json(validated, { status: 422 })

  const payload = await getPayload({ config })
  const event = await findEvent(payload, eventCode)
  if (!event || event.status !== 'scheduled') {
    return Response.json({ ok: false, error: 'This event is not accepting check-ins.' }, { status: 404 })
  }

  const attendee = await payload.create({
    collection: 'event-attendees',
    data: {
      event: event.id,
      ...validated.data,
      checkedInAt: new Date().toISOString(),
    },
    depth: 0,
    overrideAccess: false,
    context: { uncScope: 'attendees:create' },
  })

  return Response.json({ ok: true, attendee: { id: attendee.id } }, { status: 201 })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ eventCode: string }> },
) {
  const { eventCode } = await params
  const attendeeID = new URL(request.url).searchParams.get('attendeeId')?.trim()
  if (!attendeeID) {
    return Response.json({ ok: false, error: 'Attendee ID is required.' }, { status: 400 })
  }

  const payload = await getPayload({ config })
  const event = await findEvent(payload, eventCode)
  if (!event) return Response.json({ ok: false, error: 'Event not found.' }, { status: 404 })

  const result = await payload.find({
    collection: 'event-attendees',
    where: {
      and: [{ id: { equals: attendeeID } }, { event: { equals: event.id } }],
    },
    depth: 0,
    limit: 1,
    overrideAccess: false,
    context: { uncScope: 'events:manage' },
  })
  const attendee = result.docs[0]
  if (!attendee) {
    return Response.json({ ok: false, error: 'Attendee record not found.' }, { status: 404 })
  }

  await payload.delete({
    collection: 'event-attendees',
    id: attendee.id,
    overrideAccess: false,
    context: { uncScope: 'events:manage' },
  })
  return Response.json({ ok: true })
}
