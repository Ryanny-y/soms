import { CalendarPlus, ImageIcon } from 'lucide-react'
import { type FormEvent, useRef, useState } from 'react'
import type { EventItem, Organization } from '../../entities/soms/types'
import { Button } from '../../shared/ui/Button'
import { Modal } from '../../shared/ui/Modal'

export function EventFormModal({
  event,
  organizations,
  onClose,
  onSubmit,
}: {
  event?: EventItem
  organizations: Organization[]
  onClose: () => void
  onSubmit: (formData: FormData) => Promise<void> | void
}) {
  const [saving, setSaving] = useState(false)
  const [fileName, setFileName] = useState('No file chosen')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const data = new FormData(formEvent.currentTarget)
    setSaving(true)
    try {
      await onSubmit(data)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      onClose={onClose}
      subtitle={event ? 'Update event information and schedule' : 'Create a new organization event'}
      title={event ? 'Edit Event' : 'Create Event'}
    >
      <form className="grid grid-cols-2 gap-5 p-8 max-md:grid-cols-1" onSubmit={submit}>
        <label className="col-span-2 grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 max-md:col-span-1">
          Organization *
          <select
            className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case"
            defaultValue={event?.organizationId ?? organizations[0]?.id ?? ''}
            name="organizationId"
            required
          >
            <option disabled value="">Select organization</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </label>
        <FormField className="col-span-2 max-md:col-span-1" defaultValue={event?.title} label="Event Title *" name="title" placeholder="e.g. Cloud Bootcamp" required />
        <FormField className="col-span-2 max-md:col-span-1" defaultValue={event?.subtitle} label="Subtitle" name="subtitle" placeholder="Short event subtitle" />
        <FormField defaultValue={event?.eventDate} label="Event Date *" name="eventDate" placeholder="" required type="date" />
        <FormField defaultValue={event?.venue} label="Venue" name="venue" placeholder="University Auditorium" />
        <FormField defaultValue={event?.startTime} label="Start Time" name="startTime" placeholder="12:00 PM" />
        <FormField defaultValue={event?.endTime} label="End Time" name="endTime" placeholder="3:30 PM" />
        <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Status
          <select className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" defaultValue={event?.status ?? 'UPCOMING'} name="status">
            <option value="UPCOMING">Upcoming</option>
            <option value="ONGOING">Ongoing</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
        <FormField defaultValue={String(event?.maxParticipants ?? 0)} label="Max Participants" name="maxParticipants" placeholder="0" type="number" />
        <label className="col-span-2 grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 max-md:col-span-1">
          Description
          <textarea
            className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case"
            defaultValue={event?.description}
            name="description"
            placeholder="Brief description of the event"
            rows={4}
          />
        </label>
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
          <input className="size-4" defaultChecked={event?.membersOnly ?? false} name="membersOnly" type="checkbox" value="true" />
          Members only
        </label>
        <label className="col-span-2 grid gap-4 rounded-xl bg-soms-soft p-6 text-xs font-bold uppercase tracking-wide text-slate-600 max-md:col-span-1">
          <span className="flex items-center gap-2">
            <ImageIcon className="size-5 text-slate-600" />
            Event Banner
          </span>
          <span className="flex flex-wrap items-center gap-3">
            <Button className="min-h-10 px-4" onClick={() => fileInputRef.current?.click()} type="button">
              Choose File
            </Button>
            <span className="normal-case text-slate-600">{fileName}</span>
            {event?.bannerUrl && fileName === 'No file chosen' ? (
              <span className="normal-case text-slate-500">Current banner will be kept</span>
            ) : null}
          </span>
          <input
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="sr-only"
            name="banner"
            onChange={(inputEvent) => setFileName(inputEvent.target.files?.[0]?.name ?? 'No file chosen')}
            ref={fileInputRef}
            type="file"
          />
        </label>
        <div className="col-span-2 flex justify-end max-md:col-span-1">
          <Button disabled={saving} type="submit">
            <CalendarPlus className="size-4" />
            {saving ? 'Saving...' : event ? 'Save Event' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function FormField({
  className,
  defaultValue,
  label,
  name,
  placeholder,
  required,
  type = 'text',
}: {
  className?: string
  defaultValue?: string
  label: string
  name: string
  placeholder: string
  required?: boolean
  type?: string
}) {
  return (
    <label className={`grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 ${className ?? ''}`}>
      {label}
      <input
        className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case"
        defaultValue={defaultValue}
        name={name}
        placeholder={placeholder}
        required={required}
        type={type}
      />
    </label>
  )
}
