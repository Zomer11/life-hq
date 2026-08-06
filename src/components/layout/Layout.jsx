import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import XpToast from '../rpg/XpToast'
import LevelUpModal from '../rpg/LevelUpModal'
import OnboardingWizard from '../onboarding/OnboardingWizard'
import { useAchievements } from '../achievements/Achievements'
import { useApp } from '../../context/AppContext'
import ConfigBanner from '../config/ConfigBanner'

export default function Layout() {
  const { syncing } = useApp()
  useAchievements()

  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="lg:ml-60 min-h-screen p-4 md:p-6 pt-16 lg:pt-6">
        <div className="max-w-6xl mx-auto">
          <ConfigBanner />
          {syncing && (
            <p className="text-xs text-text-muted mb-2">Syncing...</p>
          )}
          <Outlet />
        </div>
      </main>
      <XpToast />
      <LevelUpModal />
      <OnboardingWizard />
    </div>
  )
}
