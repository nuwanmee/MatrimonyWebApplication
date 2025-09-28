

import { getAdminStats } from '@/lib/admin/actions/dashboard-actions'
import { DashboardCards } from '@/components/admin/DashboardCards'
import { RecentActivity } from '@/components/admin/RecentActivity'
import { UserInsights } from '@/components/admin/UserInsights'


export default async function AdminDashboard() {
  const stats = await getAdminStats()


  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-muted-foreground">
            Insights and analytics for your platform
          </p>
        </div>
        {/* Add date picker or other controls here if needed */}
      </div>

      <DashboardCards stats={stats} />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <div className="lg:col-span-4">
          <RecentActivity approvals={stats.recentApprovals} />
        </div>
        <div className="lg:col-span-3">
          {/* <UserInsights users={stats.recentUsers} growth={stats.userGrowth} /> */}
        </div>
      </div>
    </div>
  )
}