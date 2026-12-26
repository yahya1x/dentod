import type { Metadata } from 'next'
import { getMyProfile } from './actions'
import { ProfileClient } from './profile-client'

export const metadata: Metadata = { title: 'My Profile' }

export default async function ProfilePage() {
  const profile = await getMyProfile()
  return <ProfileClient profile={profile} />
}
