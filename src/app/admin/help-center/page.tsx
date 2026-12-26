import { redirect } from 'next/navigation'

export default function HelpCenterIndex() {
  redirect('/admin/help-center/categories')
}
