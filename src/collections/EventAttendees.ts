import type { Access, CollectionBeforeChangeHook, CollectionConfig } from 'payload'

const hasScope = (scope: string): Access => ({ req }) =>
  req.user?.collection === 'admins' ||
  (req.context as { uncScope?: string } | undefined)?.uncScope === scope

const enforceEligibleEvent: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const eventID =
    typeof data.event === 'object' && data.event !== null ? data.event.id : data.event
  const existingEventID =
    typeof originalDoc?.event === 'object' && originalDoc.event !== null
      ? originalDoc.event.id
      : originalDoc?.event
  const id = eventID ?? existingEventID

  if (!id) throw new Error('An event is required.')

  const event = await req.payload.findByID({
    collection: 'events',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })

  if (event.status !== 'scheduled') {
    throw new Error('This event is not accepting attendee check-ins.')
  }

  if (operation === 'create') {
    data.checkedInAt = new Date().toISOString()
  }

  return data
}

export const EventAttendees: CollectionConfig = {
  slug: 'event-attendees',
  access: {
    create: hasScope('attendees:create'),
    read: hasScope('events:manage'),
    update: () => false,
    delete: hasScope('events:manage'),
  },
  admin: {
    group: 'Visitor Management',
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'event', 'attendeeType', 'checkedInAt'],
  },
  hooks: {
    beforeChange: [enforceEligibleEvent],
  },
  fields: [
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      required: true,
      index: true,
    },
    { name: 'fullName', type: 'text', required: true },
    { name: 'phone', type: 'text', required: true },
    { name: 'email', type: 'email' },
    {
      name: 'attendeeType',
      type: 'select',
      required: true,
      options: [
        'Student',
        'Parent or guardian',
        'Faculty or staff',
        'Alumni',
        'Invited guest',
        'General public',
      ],
    },
    {
      name: 'checkedInAt',
      type: 'date',
      required: true,
      access: {
        create: () => false,
        update: () => false,
      },
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
  timestamps: true,
  versions: false,
}
