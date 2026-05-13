import { CheckCircle2, ImageIcon } from 'lucide-react'
import { type FormEvent, useRef, useState } from 'react'
import { Modal } from '../../shared/ui/Modal'
import { Button } from '../../shared/ui/Button'
import type { Organization } from '../../entities/soms/types'

export function OrganizationFormModal({
  initialOrganization,
  onClose,
  onSubmit,
}: {
  initialOrganization?: Organization
  onClose: () => void
  onSubmit: (formData: FormData) => Promise<void> | void
}) {
  const [saving, setSaving] = useState(false)
  const [fileName, setFileName] = useState('No file chosen')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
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
      subtitle={initialOrganization ? 'Update organization profile information' : 'Add a new student organization to the registry'}
      title={initialOrganization ? 'Edit Organization' : 'Register Organization'}
    >
      <form className="grid grid-cols-2 gap-5 p-8 max-md:grid-cols-1" onSubmit={submit}>
        <FormField defaultValue={initialOrganization?.name} label="Organization Name *" name="name" placeholder="e.g. Computer Science Society" required />
        <FormField defaultValue={initialOrganization?.abbreviation} label="Abbreviation *" name="abbreviation" placeholder="E.G. CSS" required />
        <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Category
          <select className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" name="category" defaultValue={initialOrganization?.category ?? 'Academic'}>
            <option>Academic</option>
            <option>Special Interest</option>
            <option>Sports/Recreation</option>
          </select>
        </label>
        <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Academic Program *
          <select className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" name="academicProgram" defaultValue={initialOrganization?.academicProgram ?? 'BSCS'}>
            <option>BSCS</option>
            <option>BSIT</option>
            <option>BSIS</option>
            <option>BSCpE</option>
          </select>
        </label>
        <FormField defaultValue={initialOrganization?.facultyAdviser} label="Faculty Adviser" name="facultyAdviser" placeholder="e.g. Prof. Maria Santos" />
        <FormField defaultValue={initialOrganization?.facultyContact} label="Faculty Contact" name="facultyContact" placeholder="Email or phone" />
        <label className="col-span-2 grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 max-md:col-span-1">
          Description
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" defaultValue={initialOrganization?.description} name="description" placeholder="Brief description of the organization" rows={4} />
        </label>
        <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Mission
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" defaultValue={initialOrganization?.mission} name="mission" rows={4} />
        </label>
        <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Vision
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" defaultValue={initialOrganization?.vision} name="vision" rows={4} />
        </label>
        <label className="col-span-2 grid gap-4 rounded-xl bg-soms-soft p-6 text-xs font-bold uppercase tracking-wide text-slate-600 max-md:col-span-1">
          <span className="flex items-center gap-2">
            <ImageIcon className="size-5 text-slate-600" />
            Organization Logo
          </span>
          <span className="flex flex-wrap items-center gap-3">
            <Button className="min-h-10 px-4" onClick={() => fileInputRef.current?.click()} type="button">
              Choose File
            </Button>
            <span className="normal-case text-slate-600">{fileName}</span>
            {initialOrganization?.logoUrl && fileName === 'No file chosen' ? (
              <span className="normal-case text-slate-500">Current logo will be kept</span>
            ) : null}
          </span>
          <input
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="sr-only"
            name="logo"
            onChange={(event) => setFileName(event.target.files?.[0]?.name ?? 'No file chosen')}
            ref={fileInputRef}
            type="file"
          />
        </label>
        <div className="col-span-2 flex justify-end max-md:col-span-1">
          <Button disabled={saving} type="submit">
            <CheckCircle2 className="size-4" />
            {saving ? 'Saving...' : initialOrganization ? 'Save Organization' : 'Register Organization'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function FormField({
  label,
  name,
  placeholder,
  required,
  defaultValue,
}: {
  label: string
  name: string
  placeholder: string
  required?: boolean
  defaultValue?: string
}) {
  return (
    <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
      {label}
      <input className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" defaultValue={defaultValue} name={name} placeholder={placeholder} required={required} />
    </label>
  )
}
