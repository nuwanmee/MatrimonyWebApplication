// components/admin/DashboardCards.tsx
'use client'

import { Activity, Users, CheckCircle, XCircle, Clock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  deactivatedUsers: number // Added inactive users count
  pendingApprovals: number
  approvedProfiles: number
  refusedProfiles: number
  userGrowth: number
}

interface DashboardCardProps {
  title: string
  value: number
  icon: React.ReactNode
  trend?: number
  onClick?: () => void
}

function DashboardCard({ title, value, icon, trend, onClick }: DashboardCardProps) {
  
  // const { pendingCount, approvedCount } = useProfileStore()
  
  return (
    <div 
      className="card h-100 cursor-pointer hover-shadow"
      onClick={onClick}
      style={{ transition: 'box-shadow 0.3s ease' }}
    >
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="card-title text-muted mb-0">{title}</h5>
          <div className="text-primary">{icon}</div>
        </div>
        <div className="mt-3">
          <h2 className="mb-1">{value}</h2>
          {trend !== undefined && (
            <span className={`small ${trend >= 0 ? 'text-success' : 'text-danger'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export function DashboardCards({ stats }: { stats: DashboardStats }) {
  const router = useRouter()

  // Initialize Bootstrap tooltips
  useEffect(() => {
    const initTooltips = () => {
      if (typeof window !== 'undefined' && window.bootstrap) {
        const tooltipTriggerList = [].slice.call(
          document.querySelectorAll('[data-bs-toggle="tooltip"]')
        )
        tooltipTriggerList.map((tooltipTriggerEl) => {
          return new window.bootstrap.Tooltip(tooltipTriggerEl)
        })
      }
    }
    initTooltips()
  }, [])

  const cards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: <Users className="h-5 w-5" />,
      trend: stats.userGrowth,
      onClick: () => router.push('/admin/users')
    },
    {
      title: 'Active Users',
      value: stats.activeUsers,
      icon: <Activity className="h-5 w-5" />,
      onClick: () => router.push('/admin/users/active')
    },
    {
      title: 'Inactive Users',
      value: stats.deactivatedUsers,
      icon: <Activity className="h-5 w-5" />,
      onClick: () => router.push('/admin/users/inactive')
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: <Clock className="h-5 w-5" />,
      onClick: () => router.push('/admin/users/approvals')
    },
    {
      title: 'Approved Profiles',
      value: stats.approvedProfiles,
      icon: <CheckCircle className="h-5 w-5" />,
      onClick: () => router.push('/admin/users/approved')
    },
    {
      title: 'Refused Profiles',
      value: stats.refusedProfiles,
      icon: <XCircle className="h-5 w-5" />,
      onClick: () => router.push('/admin/users/refused')
    }
  ]

  return (
    <div className="row g-4 mb-4">
      {cards.map((card) => (
        <div key={card.title} className="col-md-6 col-lg-4 col-xl-2">
          <DashboardCard 
            title={card.title}
            value={card.value}
            icon={card.icon}
            trend={card.trend}
            onClick={card.onClick}
          />
        </div>
      ))}
    </div>
  )
}
