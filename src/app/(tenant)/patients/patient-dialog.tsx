'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PatientForm } from '@/components/patients/patient-form'
import { createPatient } from './actions'

export function PatientDialog() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  async function handleSave(formData: FormData) {
    const id = await createPatient(formData)
    setOpen(false)
    router.push(`/patients/${id}`)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <UserPlus className="w-4 h-4" />
        Add Patient
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Patient</DialogTitle>
        </DialogHeader>
        <PatientForm onSave={handleSave} />
      </DialogContent>
    </Dialog>
  )
}
