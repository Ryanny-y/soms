import { type FormEvent } from 'react'
import { Modal } from '../../shared/ui/Modal'
import { Button } from '../../shared/ui/Button'
import type { Organization } from '../../entities/soms/types'

export function OrganizationFormModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (organization: Organization) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({
      id: crypto.randomUUID(),
      name: String(data.get('name')),
      abbreviation: String(data.get('abbreviation')),
      description: String(data.get('description')),
      logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=NewOrg',
      category: String(data.get('category')),
      academicProgram: String(data.get('academicProgram')),
      facultyAdviser: String(data.get('facultyAdviser')),
      facultyContact: String(data.get('facultyContact')),
      mission: String(data.get('mission')),
      vision: String(data.get('vision')),
      totalMembers: 0,
      activeMembers: 0,
    })
  }

  return (
    <Modal onClose={onClose} subtitle="Add a new student organization to the registry" title="Register Organization">
      <form className="grid grid-cols-2 gap-5 p-8 max-md:grid-cols-1" onSubmit={submit}>
        <FormField label="Organization Name *" name="name" placeholder="e.g. Computer Science Society" required />
        <FormField label="Abbreviation *" name="abbreviation" placeholder="E.G. CSS" required />
        <label className="grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600">
          Category
          <select className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" name="category" defaultValue="Academic">
            <option>Academic</option>
            <option>Special Interest</option>
            <option>Sports/Recreation</option>
          </select>
        </label>
        <label className="grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600">
          Academic Program *
          <select className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" name="academicProgram" defaultValue="BSCS">
            <option>BSCS</option>
            <option>BSIT</option>
            <option>BSIS</option>
            <option>BSCpE</option>
          </select>
        </label>
        <FormField label="Faculty Adviser" name="facultyAdviser" placeholder="e.g. Prof. Maria Santos" />
        <FormField label="Faculty Contact" name="facultyContact" placeholder="Email or phone" />
        <label className="col-span-2 grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600 max-md:col-span-1">
          Description
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" name="description" placeholder="Brief description of the organization" rows={4} />
        </label>
        <label className="grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600">
          Mission
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" name="mission" rows={4} />
        </label>
        <label className="grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600">
          Vision
          <textarea className="rounded-xl border border-soms-border bg-soms-soft p-4 normal-case" name="vision" rows={4} />
        </label>
        <label className="col-span-2 grid gap-2 rounded-xl bg-soms-soft p-5 text-xs font-black uppercase tracking-wide text-slate-600 max-md:col-span-1">
          Organization Logo
          <input name="logo" type="file" accept="image/*" />
        </label>
        <div className="col-span-2 flex justify-end max-md:col-span-1">
          <Button type="submit">Save Organization</Button>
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
}: {
  label: string
  name: string
  placeholder: string
  required?: boolean
}) {
  return (
    <label className="grid gap-2 text-xs font-black uppercase tracking-wide text-slate-600">
      {label}
      <input className="h-12 rounded-xl border border-soms-border bg-soms-soft px-4 normal-case" name={name} placeholder={placeholder} required={required} />
    </label>
  )
}
