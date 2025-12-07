"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Menu,
  Home,
  Building,
  Info,
  Mail,
  LayoutDashboard,
  User,
  LogOut,
  Loader2,
  ShieldCheck,
  ShoppingCart,
  CalendarDays,
  AlertCircle,
  Briefcase,
  Landmark,
  Building2,
  Palmtree,
  KeyRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Logo } from '@/components/Logo';
import { cn } from '@/lib/utils';
import React, { useContext, useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { getAuth } from 'firebase/auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { ChatContext } from '@/context/ChatContext';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu as LanguageMenu, DropdownMenuTrigger as LanguageTrigger, DropdownMenuContent as LanguageContent, DropdownMenuItem as LanguageItem } from '@/components/ui/dropdown-menu';

export function Header() {
  const t = useTranslations('Header');
  const [isOpen, setIsOpen] = React.useState(false);
  const pathname = usePathname();
  const { user, loading, userProfile, emailVerified } = useUser();
  const router = useRouter();
  const { setIsWidgetOpen, isWidgetOpen } = useContext(ChatContext);

  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { href: '/', label: t ? t('home') : 'Home', icon: Home },
    { href: '/properties', label: t ? t('properties') : 'Properties', icon: Building },
    { href: '/about', label: t ? t('about') : 'About', icon: Info },
    { href: '/contact', label: t ? t('contact') : 'Contact', icon: Mail },
  ];

  const handleSignOut = async () => {
    try {
      await getAuth().signOut();
      router.push('/');
    } catch (error) {
      console.error('Error signing out: ', error);
    }
  };

  const getDashboardUrl = () => {
    if (!user || !userProfile) return '#';
    switch (userProfile.role) {
      case 'admin':
        return '/admin';
      case 'seller':
        return `/seller/${user.uid}`;
      case 'buyer':
        return '/buyer/dashboard';
      default:
        return '/';
    }
  };

  const sellerAvatars: Record<string, React.FC<any>> = {
    briefcase: Briefcase,
    user: User,
    landmark: Landmark,
    building2: Building2,
    palmtree: Palmtree,
    'shopping-bag': ShoppingCart,
    'key-round': KeyRound,
    building: Building,
  };

  const avatarSrc = userProfile?.selectedAvatar ? null : userProfile?.photoURL || user?.photoURL;
  const SelectedAvatarIcon = userProfile?.selectedAvatar ? sellerAvatars[userProfile.selectedAvatar] : null;
  const isUserLoggedIn = !!user && !!userProfile;

  return (
    <header className={cn('sticky top-0 z-40 w-full border-b transition-colors duration-300', 'bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-border')}>
      <div className="container flex h-16 items-center justify-between">
        <Logo className={cn('hidden md:flex')} />
        {/* Mobile Menu */}
        <div className="md:hidden">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[400px]">
              <SheetHeader>
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              </SheetHeader>
              <div className="p-4">
                <Logo className="mb-8" />
                <nav className="flex flex-col gap-4">
                  {navLinks.map((link) => {
                    const isActive = pathname.replace(/^(\/en|\/ar)/, '') === link.href || (pathname.replace(/^(\/en|\/ar)/, '') === '' && link.href === '/');
                    return (
                      <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)} className={cn('flex items-center gap-3 rounded-md p-3 text-lg font-medium transition-colors hover:bg-accent', isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground')}>
                        <link.icon className="h-5 w-5" />
                        {link.label}
                      </Link>
                    );
                  })}
                  {isUserLoggedIn && (
                    <Link href={getDashboardUrl()} onClick={() => setIsOpen(false)} className={cn('flex items-center gap-3 rounded-md p-3 text-lg font-medium transition-colors hover:bg-accent', pathname.replace(/^(\/en|\/ar)/, '') === getDashboardUrl() ? 'bg-accent text-accent-foreground' : 'text-muted-foreground')}>
                      <LayoutDashboard className="h-5 w-5" />
                      {t('dashboard')}
                    </Link>
                  )}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => {
            const isActive = pathname.replace(/^(\/en|\/ar)/, '') === link.href || (pathname.replace(/^(\/en|\/ar)/, '') === '' && link.href === '/');
            return (
              <Link key={link.href} href={link.href} className={cn('relative text-sm font-medium transition-colors hover:text-primary py-2', isActive ? 'text-primary' : 'text-muted-foreground', 'after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-full after:bg-primary after:transition-transform after:duration-300', isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100')}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <LanguageMenu>
            <LanguageTrigger asChild>
              <Button variant="ghost" size="sm">{t ? t('language') : 'Language'}</Button>
            </LanguageTrigger>
            <LanguageContent align="end" forceMount>
              <LanguageItem onClick={() => {
                const newPath = pathname.replace(/^(\/en|\/ar)/, '/en');
                document.cookie = `NEXT_LOCALE=en; path=/; max-age=31536000; SameSite=Lax`;
                router.push(newPath.startsWith('/en') ? newPath : `/en${newPath}`);
              }}>
                {t ? t('english') : 'English'}
              </LanguageItem>
              <LanguageItem onClick={() => {
                const newPath = pathname.replace(/^(\/en|\/ar)/, '/ar');
                document.cookie = `NEXT_LOCALE=ar; path=/; max-age=31536000; SameSite=Lax`;
                router.push(newPath.startsWith('/ar') ? newPath : `/ar${newPath}`);
              }}>
                {t ? t('arabic') : 'Arabic'}
              </LanguageItem>
            </LanguageContent>
          </LanguageMenu>
          {loading ? (
            <Loader2 className={cn('h-6 w-6 animate-spin')} />
          ) : isUserLoggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-9 w-9">
                    {avatarSrc && <AvatarImage src={avatarSrc} alt={user?.displayName || 'User'} />}
                    <AvatarFallback className="bg-muted">
                      {SelectedAvatarIcon ? <SelectedAvatarIcon className="h-5 w-5 text-muted-foreground" /> : <User />}
                    </AvatarFallback>
                  </Avatar>
                  {isClient && !emailVerified && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-destructive ring-2 ring-background" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{t ? t('emailNotVerified') : 'Email not verified'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <div className="text-sm font-medium leading-none flex items-center">
                      {user?.displayName || `${userProfile?.firstName || ''} ${userProfile?.lastName || ''}`}
                      {isClient && !emailVerified && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <AlertCircle className="h-4 w-4 text-destructive ml-2" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{t ? t('emailNotVerified') : 'Email not verified'}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                    <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={getDashboardUrl()}>
                    {userProfile?.role === 'admin' && <ShieldCheck className="mr-2 h-4 w-4" />}
                    {userProfile?.role === 'seller' && <LayoutDashboard className="mr-2 h-4 w-4" />}
                    {userProfile?.role === 'buyer' && <ShoppingCart className="mr-2 h-4 w-4" />}
                    {userProfile?.role === 'admin'
                      ? t ? t('adminPanel') : 'Admin Panel'
                      : userProfile?.role === 'seller'
                        ? t ? t('myProperties') : 'My Properties'
                        : t ? t('myFavorites') : 'My Favorites'}
                  </Link>
                </DropdownMenuItem>
                {userProfile?.role === 'buyer' && (
                  <DropdownMenuItem asChild>
                    <Link href="/buyer/my-bookings">
                      <CalendarDays className="mr-2 h-4 w-4" />
                      {t('myBookings')}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  {t ? t('logOut') : 'Log out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild>
                <Link href="/login">{t ? t('logIn') : 'Log In'}</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">{t ? t('signUp') : 'Sign Up'}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
