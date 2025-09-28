

// app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from "@/components/layout/Navbar";
import BootstrapClient from "@/components/BootstrapClient"; // Direct import
import BootstrapLoader from "@/components/BootstrapLoader";
import 'bootstrap/dist/css/bootstrap.min.css';
import Providers from './provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Matrimony App',
  description: 'Find your perfect match',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // return (
  //   <html lang="en">
  //     <body className={inter.className}>
  //       <Providers />
  //       <Navbar />
  //       {children}
  //       <BootstrapClient />
  //       <BootstrapLoader />
  //       </Providers>

        
  //     </body>
  //   </html>
  // );
 return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
          <BootstrapClient />
        </Providers>
      </body>
    </html>
  );

}