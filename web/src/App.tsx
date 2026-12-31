import { NavLink, Route, Routes } from 'react-router'
import { DeadEnd } from './DeadEnd.tsx'
import { EmployeePage } from './employees/EmployeePage.tsx'
import { EmployeesPage } from './employees/EmployeesPage.tsx'
import { NewEmployeePage } from './employees/NewEmployeePage.tsx'
import { InsightsPage } from './insights/InsightsPage.tsx'

export function App() {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-8 px-6">
          <span className="font-semibold text-primary">ACME Salaries</span>
          <nav className="flex gap-6 text-sm font-medium">
            <NavLink to="/" className="aria-[current=page]:text-primary">
              Employees
            </NavLink>
            <NavLink to="/insights" className="aria-[current=page]:text-primary">
              Insights
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        <Routes>
          <Route path="/" element={<EmployeesPage />} />
          <Route path="/employees/new" element={<NewEmployeePage />} />
          <Route path="/employees/:id" element={<EmployeePage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="*" element={<DeadEnd message="This page does not exist." />} />
        </Routes>
      </main>
    </>
  )
}
