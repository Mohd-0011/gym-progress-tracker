import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/form-checker', label: 'Form Checker', icon: '🎯' },
  { to: '/log', label: 'Log Workout', icon: '📝' },
  { to: '/auto-detect', label: 'Auto Detect', icon: '🤖' },
  { to: '/photos', label: 'Progress Photos', icon: '📸' },
]

export default function AppShell() {
  return (
    <div className="flex min-h-screen bg-[#0f0f11] text-gray-100">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-[#161618] border-r border-white/10 flex flex-col">
        <div className="px-5 py-5 border-b border-white/10">
          <h1 className="text-lg font-bold text-white tracking-tight">
            <span className="text-violet-400">Gym</span> Tracker
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">AI Form Analysis</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-violet-600/20 text-violet-300 font-medium'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-3 border-t border-white/10 text-xs text-gray-600">
          MediaPipe Pose · v1.0
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
