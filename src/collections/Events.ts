import type { Access, CollectionConfig, CollectionBeforeDeleteHook } from 'payload'

const hasScope = (scope: string): Access => ({ req }) =>
  req.user?.collection === 'admins' ||
  (req.context as { uncScope?: string } | undefined)?.uncScope === scope

const deleteEventAttendees: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'event-attendees',
    where: {
      event: {
        equals: id,
      },
    },
    overrideAccess: true,
    req,
  })
}

export const Events: CollectionConfig = {
  slug: 'events',
  access: {
    create: hasScope('events:manage'),
    read: ({ req }) =>
      req.user?.collection === 'admins' ||
      ['events:manage', 'event:lookup'].includes(
        (req.context as { uncScope?: string } | undefined)?.uncScope ?? '',
      ),
    update: hasScope('events:manage'),
    delete: hasScope('events:manage'),
  },
  admin: {
    group: 'Visitor Management',
    useAsTitle: 'name',
    defaultColumns: ['eventCode', 'name', 'date', 'venue', 'status'],
  },
  hooks: {
    beforeDelete: [deleteEventAttendees],
  },
  fields: [
    {
      name: 'eventCode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    { name: 'name', type: 'text', required: true },
    { name: 'category', type: 'text', required: true },
    { name: 'date', type: 'text', required: true, index: true },
    { name: 'arrival', type: 'text', required: true },
    { name: 'departure', type: 'text', required: true },
    { name: 'venue', type: 'text', required: true },
    { name: 'organizer', type: 'text', required: true },
    { name: 'organizerEmail', type: 'email', required: true },
    { name: 'expectedAttendees', type: 'number', required: true, min: 1 },
    { name: 'audience', type: 'text', required: true },
    { name: 'description', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      options: [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Closed', value: 'closed' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
  versions: false,
}
