// app/admin/layout.tsx
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import 'bootstrap/dist/css/bootstrap.min.css'
import RealTimeListener from '@/components/RealTimeListener';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div>
      {/* <RealTimeListener /> */}
    <div className="d-flex">
    
      <AdminSidebar />
      <main className="flex-grow-1 p-4">
        {children}
      </main>
    </div>
    </div>
  )
}

