'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Loading from '@/app/[locale]/loading';

interface AuthGuardProps {
  children: React.ReactNode;
  roles: Array<'admin' | 'seller' | 'buyer'>;
}

export default function AuthGuard({ children, roles }: AuthGuardProps) {
  const { user, userProfile, loading, claimsLoading } = useUser();
  const router = useRouter();

  const finalLoading = loading || claimsLoading;

  useEffect(() => {
    if (!finalLoading) {
      if (!user) {
        // If loading is finished and there's no user, redirect to login
        router.push('/login');
      } else if (userProfile && !roles.includes(userProfile.role)) {
        // If user's role is not in the allowed list, redirect to home
        // This is a safeguard. The redirect should ideally happen based on the token's role claim first.
        router.push('/');
      }
    }
  }, [user, userProfile, finalLoading, roles, router]);

  // While loading auth state, claims, or profile, show a full-screen loading indicator
  if (finalLoading) {
    return <Loading />;
  }

  // If the user's role is permitted, render the children components
  if (user && userProfile && roles.includes(userProfile.role)) {
    return <>{children}</>;
  }

  // Fallback, though the useEffect should handle redirection.
  // This helps prevent rendering children with incorrect permissions while router is redirecting.
  return <Loading />;
}
