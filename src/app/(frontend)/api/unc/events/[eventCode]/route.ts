import config from '@payload-config'
import { getPayload } from 'payload'
import { publicEvent } from '@/lib/unc-events'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventCode: string }> },
) {
  const { eventCode } = await params
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'events',
    where: { eventCode: { equals: eventCode } },
    depth: 0,
    limit: 1,
    overrideAccess: false,
    context: { uncScope: 'event:lookup' },
  })
  const event = result.docs[0]

  if (!event || event.status !== 'scheduled') {
    return Response.json({ ok: false, error: 'Event not found or no longer available.' }, { status: 404 })
  }

  return Response.json({
    ok: true,
    event: { ...publicEvent(event as unknown as Record<string, unknown>), attendees: [] },
  })
}
