
'use client';

import Link from 'next/link';
import {
  CarFront,
  CalendarDays,
  CreditCard,
  Users,
  ClipboardList,
  UserCircle,
  LockKeyhole,
  ArrowUpRight,
  Bell,
  Clock3,
  Settings,
  Wallet,
  FileText,
  ChevronRight,
  CircleHelp,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth.types';

interface DashboardOverviewProps {
  role: UserRole;
}

interface WorkspaceItem {
  title: string;
  description: string;
  icon: typeof CarFront;
}

interface RoleContent {
  heading: string;
  description: string;
  workspaceTitle: string;
  workspaceDescription: string;
  cards: WorkspaceItem[];
}

const roleContent: Record<UserRole, RoleContent> = {
  customer: {
    heading: 'Your rental workspace',
    description:
      'Find your next vehicle, keep track of your bookings and manage your rental experience.',
    workspaceTitle: 'Rental services',
    workspaceDescription:
      'Everything you need to manage your vehicle rentals.',
    cards: [
      {
        title: 'Browse vehicles',
        description:
          'Explore available vehicles and find one that suits your journey.',
        icon: CarFront,
      },
      {
        title: 'My bookings',
        description:
          'View your reservations and keep track of booking requests.',
        icon: CalendarDays,
      },
      {
        title: 'Payments',
        description:
          'Access your rental payment and transaction information.',
        icon: CreditCard,
      },
    ],
  },

  owner: {
    heading: 'Your vehicle business',
    description:
      'Manage your vehicle listings, respond to rental requests and oversee your rental operations.',
    workspaceTitle: 'Vehicle operations',
    workspaceDescription:
      'Tools for managing your vehicles and rental activity.',
    cards: [
      {
        title: 'My vehicles',
        description:
          'View and manage the vehicles registered under your account.',
        icon: CarFront,
      },
      {
        title: 'Booking requests',
        description:
          'Review customer requests and manage incoming reservations.',
        icon: ClipboardList,
      },
      {
        title: 'Earnings',
        description:
          'Keep track of rental income and payment information.',
        icon: Wallet,
      },
    ],
  },

  admin: {
    heading: 'Platform administration',
    description:
      'Manage platform operations, oversee accounts and maintain the vehicle rental marketplace.',
    workspaceTitle: 'Administration',
    workspaceDescription:
      'Platform management and oversight tools.',
    cards: [
      {
        title: 'User management',
        description:
          'Manage customer and vehicle owner accounts.',
        icon: Users,
      },
      {
        title: 'Vehicle management',
        description:
          'Review and oversee vehicle listings on the platform.',
        icon: CarFront,
      },
      {
        title: 'Booking management',
        description:
          'Monitor reservations and booking operations.',
        icon: CalendarDays,
      },
    ],
  },
};

const roleLabels: Record<UserRole, string> = {
  customer: 'Customer account',
  owner: 'Vehicle owner account',
  admin: 'Administrator account',
};

export default function DashboardOverview({
  role,
}: DashboardOverviewProps) {
  const { user } = useAuth();
  const content = roleContent[role];

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="space-y-8">

      <section className="flex flex-col justify-between gap-5 border-b border-[#dce5e5] pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#237c78]" />
            <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#237c78]">
              {roleLabels[role]}
            </p>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#173747] sm:text-[28px]">
            Welcome back, {firstName}
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#61737c]">
            {content.description}
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-[#cbd7da] bg-white px-4 py-2.5 text-sm font-semibold text-[#294653] transition hover:border-[#237c78] hover:bg-[#f7faf9] sm:self-auto"
        >
          <UserCircle size={17} />
          My profile
          <ArrowUpRight size={15} />
        </Link>
      </section>

      <section>
        <div className="mb-4">
          <h3 className="text-[17px] font-bold text-[#203944]">
            {content.workspaceTitle}
          </h3>

          <p className="mt-1 text-sm text-[#71828a]">
            {content.workspaceDescription}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {content.cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="group flex min-h-[190px] flex-col rounded-xl border border-[#dce5e5] bg-white p-5 transition duration-200 hover:border-[#a8c9c4] hover:shadow-[0_5px_18px_rgba(23,55,71,0.06)]"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e7f2f0] text-[#237c78]">
                    <Icon size={21} strokeWidth={1.8} />
                  </div>

                  <span className="rounded-md bg-[#f2f4f4] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#788990]">
                    Coming soon
                  </span>
                </div>

                <div className="mt-5">
                  <h4 className="text-[14px] font-bold text-[#203944]">
                    {card.title}
                  </h4>

                  <p className="mt-1.5 text-[12px] leading-5 text-[#71828a]">
                    {card.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">

        {/* Recent activity */}
        <section className="overflow-hidden rounded-xl border border-[#dce5e5] bg-white">
          <div className="flex items-center justify-between border-b border-[#e8eded] px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-[#203944]">
                Recent activity
              </h3>
              <p className="mt-0.5 text-xs text-[#829097]">
                Updates related to your account
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f3f6f5] text-[#617780]">
              <Clock3 size={18} />
            </div>
          </div>

          <div className="flex min-h-[190px] flex-col items-center justify-center px-6 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#edf3f2] text-[#66847f]">
              <Bell size={21} strokeWidth={1.7} />
            </div>

            <h4 className="mt-4 text-sm font-semibold text-[#354c57]">
              No recent activity
            </h4>

            <p className="mt-1 max-w-sm text-xs leading-5 text-[#829097]">
              When you start using the platform, relevant updates and account
              activity will appear here.
            </p>
          </div>
        </section>

        {/* Account shortcuts */}
        <section className="overflow-hidden rounded-xl border border-[#dce5e5] bg-white">
          <div className="border-b border-[#e8eded] px-5 py-4">
            <h3 className="text-sm font-bold text-[#203944]">
              Account management
            </h3>

            <p className="mt-0.5 text-xs text-[#829097]">
              Your personal account and security
            </p>
          </div>

          <div className="p-2">
            <Link
              href="/profile"
              className="group flex items-center gap-3 rounded-lg px-3 py-3 transition hover:bg-[#f3f7f6]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3f2] text-[#237c78]">
                <UserCircle size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#354c57]">
                  Personal information
                </p>
                <p className="mt-0.5 text-[11px] text-[#829097]">
                  Update your profile details
                </p>
              </div>

              <ChevronRight
                size={17}
                className="text-[#a0adb1] transition group-hover:translate-x-0.5 group-hover:text-[#237c78]"
              />
            </Link>

            <div className="mx-3 border-t border-[#edf0f0]" />

            <Link
              href="/change-password"
              className="group flex items-center gap-3 rounded-lg px-3 py-3 transition hover:bg-[#f3f7f6]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3f2] text-[#237c78]">
                <LockKeyhole size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#354c57]">
                  Password and security
                </p>
                <p className="mt-0.5 text-[11px] text-[#829097]">
                  Manage your account password
                </p>
              </div>

              <ChevronRight
                size={17}
                className="text-[#a0adb1] transition group-hover:translate-x-0.5 group-hover:text-[#237c78]"
              />
            </Link>

            <div className="mx-3 border-t border-[#edf0f0]" />

            <Link
              href="/settings"
              className="group flex items-center gap-3 rounded-lg px-3 py-3 transition hover:bg-[#f3f7f6]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3f2] text-[#237c78]">
                <Settings size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#354c57]">
                  Account settings
                </p>
                <p className="mt-0.5 text-[11px] text-[#829097]">
                  View your account preferences
                </p>
              </div>

              <ChevronRight
                size={17}
                className="text-[#a0adb1] transition group-hover:translate-x-0.5 group-hover:text-[#237c78]"
              />
            </Link>
          </div>
        </section>
      </div>

      {/* Footer note */}
      <div className="flex items-center gap-2 border-t border-[#dce5e5] pt-4 text-xs text-[#829097]">
        <CircleHelp size={15} />
        <p>
          Need help managing your account? Visit your account settings.
        </p>
      </div>
    </div>
  );
}
