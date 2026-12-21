'use client';

import { useState } from 'react';
import type { ReactNode, ElementType } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  LayoutDashboard,
  CarFront,
  CalendarDays,
  Clock3,
  CreditCard,
  Star,
  Users,
  ClipboardList,
  Megaphone,
  BarChart3,
  UserCircle,
  Settings,
  LockKeyhole,
  LogOut,
  ChevronRight,
  PlusCircle,
  Wallet,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth.types';

interface DashboardLayoutProps {
  title: string;
  children?: ReactNode;
}

interface NavigationItem {
  label: string;
  href?: string;
  icon: ElementType;
  comingSoon?: boolean;
}

const navigation: Record<UserRole, NavigationItem[]> = {
  customer: [
    { label: 'Overview', href: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'Browse Vehicles', icon: CarFront, comingSoon: true },
    { label: 'My Bookings', icon: CalendarDays, comingSoon: true },
    { label: 'Booking History', icon: Clock3, comingSoon: true },
    { label: 'Payments', icon: CreditCard, comingSoon: true },
    { label: 'My Reviews', icon: Star, comingSoon: true },
  ],

  owner: [
    { label: 'Overview', href: '/owner/dashboard', icon: LayoutDashboard },
    { label: 'My Vehicles', icon: CarFront, comingSoon: true },
    { label: 'Add Vehicle', icon: PlusCircle, comingSoon: true },
    { label: 'Manage Bookings', icon: CalendarDays, comingSoon: true },
    { label: 'Booking Requests', icon: ClipboardList, comingSoon: true },
    { label: 'Earnings', icon: Wallet, comingSoon: true },
    { label: 'Reviews', icon: Star, comingSoon: true },
  ],

  admin: [
    { label: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Manage Users', icon: Users, comingSoon: true },
    { label: 'Manage Vehicles', icon: CarFront, comingSoon: true },
    { label: 'Manage Bookings', icon: CalendarDays, comingSoon: true },
    { label: 'Payments', icon: CreditCard, comingSoon: true },
    { label: 'Announcements', icon: Megaphone, comingSoon: true },
    { label: 'Reports', icon: BarChart3, comingSoon: true },
    { label: 'Reviews', icon: Star, comingSoon: true },
  ],
};

export default function DashboardLayout({
  title,
  children,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = user?.role ?? 'customer';
  const menuItems = navigation[role];

  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U';

  const roleLabel =
    role === 'admin'
      ? 'Administrator'
      : role === 'owner'
        ? 'Vehicle Owner'
        : 'Customer';

  const accountLinks = [
    {
      label: 'My Profile',
      href: '/profile',
      icon: UserCircle,
      active: pathname === '/profile',
    },
    {
      label: 'Account Settings',
      href: '/settings',
      icon: Settings,
      active:
        pathname === '/settings' ||
        pathname === '/delete-account',
    },
    {
      label: 'Change Password',
      href: '/change-password',
      icon: LockKeyhole,
      active: pathname === '/change-password',
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#173747] text-white">
      {/* Brand */}
      <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#237c78] shadow-sm">
          <CarFront size={23} strokeWidth={2.2} className="text-white" />
        </div>

        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-tight text-white">
            VehicleHub
          </h2>
          <p className="text-[11px] tracking-wide text-[#b6c8ce]">
            MANAGEMENT PLATFORM
          </p>
        </div>
      </div>

      {/* Main navigation heading */}
      <div className="px-5 pb-3 pt-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9bb0b9]">
          Workspace
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = item.href === pathname;

          if (item.comingSoon) {
            return (
              <div
                key={item.label}
                title="This feature is not available yet"
                className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-[11px] text-[13px] text-[#b3c2c8]/75"
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} strokeWidth={1.8} />
                  {item.label}
                </span>

                <span className="rounded px-1.5 py-0.5 text-[9px] font-medium text-[#a9bbc2]">
                  SOON
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href!}
              onClick={closeMobileMenu}
              className={`group flex items-center gap-3 rounded-lg px-3 py-[11px] text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-[#237c78] text-white shadow-sm'
                  : 'text-[#d1dde1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                size={18}
                strokeWidth={1.9}
                className={active ? 'text-white' : 'text-[#b5c7ce] group-hover:text-white'}
              />

              <span>{item.label}</span>

              {active && (
                <ChevronRight
                  size={16}
                  className="ml-auto text-white/90"
                />
              )}
            </Link>
          );
        })}

        {/* Account navigation */}
        <div className="px-2 pb-3 pt-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9bb0b9]">
            Account
          </p>
        </div>

        {accountLinks.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMobileMenu}
              className={`group flex items-center gap-3 rounded-lg px-3 py-[11px] text-[13px] font-medium transition-colors ${
                item.active
                  ? 'bg-[#237c78] text-white shadow-sm'
                  : 'text-[#d1dde1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                size={18}
                strokeWidth={1.9}
                className={item.active ? 'text-white' : 'text-[#b5c7ce] group-hover:text-white'}
              />

              <span>{item.label}</span>

              {item.active && (
                <ChevronRight
                  size={16}
                  className="ml-auto text-white/90"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] font-medium text-[#f0c5c5] transition-colors hover:bg-red-400/10 hover:text-white"
        >
          <LogOut size={18} strokeWidth={1.9} />
          Sign Out
        </button>

        <p className="px-3 pb-1 pt-2 text-[10px] text-[#91a8b1]">
          VehicleHub · Management Platform
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3f5f4]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation"
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-[#10232d]/60 backdrop-blur-[2px]"
          />

          <aside className="absolute inset-y-0 left-0 w-[280px] shadow-2xl">
            <div className="absolute right-3 top-4 z-10">
              <button
                aria-label="Close menu"
                onClick={closeMobileMenu}
                className="rounded-lg p-2 text-white transition hover:bg-white/10"
              >
                <X size={21} />
              </button>
            </div>

            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main application */}
      <div className="min-h-screen lg:pl-[252px]">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#e0e7e8] bg-white px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[#405762] transition hover:bg-[#edf2f1] lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-[16px] font-bold tracking-tight text-[#1c2d36] sm:text-[18px]">
                {title}
              </h1>
              <p className="hidden text-[11px] text-[#71828a] sm:block">
                Vehicle Management Platform
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <div className="hidden text-right sm:block">
              <p className="max-w-[210px] truncate text-[12px] font-semibold text-[#263b45]">
                {user?.fullName}
              </p>
              <p className="text-[11px] text-[#71828a]">
                {roleLabel} Account
              </p>
            </div>

            <Link
              href="/profile"
              aria-label="Open my profile"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#cfe2df] bg-[#e7f2f0] text-[12px] font-bold text-[#1e716c] transition hover:border-[#237c78] hover:bg-[#d9ebe7]"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {children}
        </main>
      </div>
    </div>
  );
}
