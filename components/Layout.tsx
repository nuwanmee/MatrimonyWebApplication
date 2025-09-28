// components/Layout.tsx
'use client'

import Link from 'next/link';
import { useSession } from 'next-auth/react';

export default function Layout({ children, title }: { children: React.ReactNode, title: string }) {
  const { data: session } = useSession();
  
  return (
    <div className="min-h-screen">
      <nav className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-xl font-bold">Matrimony App</Link>
          <div className="flex space-x-4">
            {session && (
              <Link href="/profile" className="px-3 py-2 hover:text-blue-600">
                My Profile
              </Link>
            )}
            {/* Other navigation links */}
          </div>
        </div>
      </nav>
      
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">{title}</h1>
        {children}
      </main>
    </div>
  );
}

