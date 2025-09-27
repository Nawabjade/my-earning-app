'use client';

import React from 'react';
import { useUser } from '@/hooks/use-user';
import { useBtcPrice } from '@/hooks/use-btc-price';
import { AuthForm } from '@/components/earnx/AuthForm';
import { WalletCard } from '@/components/earnx/WalletCard';
import { QuickActionsCard } from '@/components/earnx/QuickActionsCard';
import { ReferralCard } from '@/components/earnx/ReferralCard';
import { HistoryCard } from '@/components/earnx/HistoryCard';
import { AdminCard } from '@/components/earnx/AdminCard';
import { Logo } from '@/components/earnx/Logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

function Header({ user, onLogout }: { user: User | null; onLogout: () => void }) {
  return (
    <header className="flex items-center justify-between gap-3 mb-6">
      <div className="flex items-center gap-3">
        <Logo />
        <div>
          <div className="text-lg font-bold text-foreground font-headline">EarnX Digital</div>
          <p className="text-xs text-muted-foreground">Tasks • Ads • BTC view</p>
        </div>
      </div>
      {user && (
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-code hidden sm:inline-flex">UID: {user.id.slice(0,10)}...</Badge>
          <Button variant="secondary" size="sm" onClick={onLogout}>Logout</Button>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="text-center p-6 opacity-75">
      <p className="text-sm text-muted-foreground">Now connected to Firebase for a real backend.</p>
      <Link href="/admin" className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors">
        Admin Panel
      </Link>
    </footer>
  );
}

function AppSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <Skeleton className="h-[250px] w-full" />
        </div>
        <div className="lg:col-span-2">
          <Skeleton className="h-[250px] w-full" />
        </div>
      </div>
      <Skeleton className="h-[200px] w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-[300px] w-full" />
        <Skeleton className="h-[300px] w-full" />
      </div>
    </div>
  )
}

export default function Home() {
  const { 
    user, 
    login, 
    signup,
    logout,
    addReward,
    applyReferral,
    withdraw,
    resetAccount,
    isClient,
    loading,
  } = useUser();

  const { btcPrice, lastUpdated, refreshPrice } = useBtcPrice();

  if (!isClient || loading) {
    return (
       <div className="min-h-screen flex flex-col">
          <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8">
             <Header user={null} onLogout={() => {}} />
             <AppSkeleton />
          </main>
          <Footer />
       </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8">
        <Header user={user} onLogout={logout} />
        {!user ? (
          <AuthForm onLogin={login} onSignup={signup} />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1">
                <WalletCard user={user} btcPrice={btcPrice} lastUpdated={lastUpdated} onRefresh={refreshPrice} />
              </div>
              <div className="lg:col-span-2">
                <QuickActionsCard 
                  user={user} 
                  btcPrice={btcPrice}
                  addReward={addReward} 
                  applyReferral={applyReferral}
                  withdraw={withdraw}
                />
              </div>
            </div>
            
            <ReferralCard user={user} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <HistoryCard history={user.history} />
              <AdminCard onReset={resetAccount} />
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
