import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import DashboardPage from './components/dashboard/DashboardPage'
import FormCheckerPage from './components/form-checker/FormCheckerPage'
import WorkoutLogPage from './components/workout-log/WorkoutLogPage'
import AutoDetectPage from './components/auto-detect/AutoDetectPage'
import PhotosPage from './components/photos/PhotosPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="form-checker" element={<FormCheckerPage />} />
          <Route path="log" element={<WorkoutLogPage />} />
          <Route path="auto-detect" element={<AutoDetectPage />} />
          <Route path="photos" element={<PhotosPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
