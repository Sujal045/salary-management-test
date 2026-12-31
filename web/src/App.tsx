import { NavLink, Route, Routes } from 'react-router'
import { EmployeePage } from './employees/EmployeePage.tsx'
import { EmployeesPage } from './employees/EmployeesPage.tsx'
import { NewEmployeePage } from './employees/NewEmployeePage.tsx'

export function App() {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-8 px-6">
          <span className="font-semibold text-primary">ACME Salaries</span>
          <nav>
            <NavLink to="/" className="text-sm font-medium">
              Employees
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        <Routes>
          <Route path="/" element={<EmployeesPage />} />
          <Route path="/employees/new" element={<NewEmployeePage />} />
          <Route path="/employees/:id" element={<EmployeePage />} />
        </Routes>
      </main>
    </>
  )
}
