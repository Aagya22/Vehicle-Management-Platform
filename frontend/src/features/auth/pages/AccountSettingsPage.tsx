
'use client';

import Link from 'next/link';
import {
  UserRound,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Bell,
  ChevronRight,
  AlertTriangle,
  CalendarDays,
  Settings,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

export default function AccountSettingsPage() {
  const { user } = useAuth();

  const settingsSections = [
    {
      title: 'Personal Information',
      description: 'Manage your name and personal account details.',
      icon: UserRound,
      href: '/profile',
      action: 'View Profile',
    },
    {
      title: 'Password & Security',
      description: 'Change your password to keep your account secure.',
      icon: LockKeyhole,
      href: '/change-password',
      action: 'Change Password',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-7">

      {/* Heading */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Settings size={16} />
          Account Management
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Account Settings
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Manage your account details, security and preferences.
        </p>
      </div>

      {/* Account Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <UserRound size={27} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900">
              {user?.fullName || 'Your Account'}
            </h3>

            <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
              <Mail size={14} />
              {user?.email}
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium capitalize text-slate-700">
            {user?.role} account
          </span>
        </div>
      </section>

      {/* General Settings */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            General Settings
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Manage your personal details and account security.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {settingsSections.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex items-center gap-4 px-5 py-5 transition hover:bg-slate-50 sm:px-6"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>

                <span className="hidden text-sm font-medium text-slate-600 group-hover:text-slate-900 sm:block">
                  {item.action}
                </span>

                <ChevronRight
                  size={19}
                  className="shrink-0 text-slate-400 transition group-hover:translate-x-1"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Notifications
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Manage how the platform communicates with you.
          </p>
        </div>

        <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Bell size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Notification Preferences
              </h4>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                Coming Soon
              </span>
            </div>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Notification controls for booking updates, reminders and
              platform announcements will be available here.
            </p>
          </div>
        </div>
      </section>

      {/* Account Information */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Account Information
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Details associated with your platform account.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
            <CalendarDays size={19} className="shrink-0 text-slate-400" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800">
                Account type
              </p>
              <p className="mt-1 text-sm capitalize text-slate-500">
                {user?.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
            <ShieldCheck size={19} className="shrink-0 text-slate-400" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800">
                Account security
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Password protected account
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="overflow-hidden rounded-xl border border-red-200 bg-white">
        <div className="border-b border-red-100 bg-red-50/50 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-700" />
            <h3 className="font-semibold text-red-900">
              Danger Zone
            </h3>
          </div>

          <p className="mt-1 text-sm text-red-800">
            Actions here can permanently affect your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-semibold text-slate-900">
              Delete Account
            </h4>
            <p className="mt-1 text-sm leading-5 text-slate-500">
              Permanently delete your account. This action cannot be undone.
            </p>
          </div>

          <Link
            href="/delete-account"
            className="shrink-0 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            Delete Account
          </Link>
        </div>
      </section>

    </div>
  );
}
