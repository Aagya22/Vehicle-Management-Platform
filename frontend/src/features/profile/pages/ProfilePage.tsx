
'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Camera,
  UserCircle,
  Trash2,
  Save,
  X,
  Pencil,
  Mail,
  CalendarDays,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import {
  getProfileApi,
  updateProfileApi,
  uploadProfilePictureApi,
  removeProfilePictureApi,
} from '../api/profile.api';

import type { UserProfile } from '../types/profile.types';

export default function ProfilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadProfile = async () => {
    try {
      setErrorMessage('');

      const response = await getProfileApi();

      setProfile(response.user);
      setFullName(response.user.fullName);
    } catch {
      setErrorMessage('Unable to load your profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const handleUpdate = async () => {
    if (!fullName.trim()) {
      setErrorMessage('Full name cannot be empty.');
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await updateProfileApi({
        fullName: fullName.trim(),
      });

      setProfile(response.user);
      setFullName(response.user.fullName);
      setIsEditing(false);

      setSuccessMessage('Your profile has been updated successfully.');
    } catch {
      setErrorMessage('Unable to update your profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePictureUpload = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Only JPG, PNG and WebP images are supported.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await uploadProfilePictureApi(file);

      setProfile(response.user);
      setSuccessMessage('Profile picture updated successfully.');
    } catch {
      setErrorMessage('Unable to upload your profile picture.');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const handleRemovePicture = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to remove your profile picture?',
    );

    if (!confirmed) return;

    try {
      setIsRemoving(true);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await removeProfilePictureApi();

      setProfile(response.user);
      setSuccessMessage('Profile picture removed successfully.');
    } catch {
      setErrorMessage('Unable to remove your profile picture.');
    } finally {
      setIsRemoving(false);
    }
  };

  const handleCancelEdit = () => {
    if (profile) {
      setFullName(profile.fullName);
    }

    setIsEditing(false);
    setErrorMessage('');
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm text-slate-500">Loading your profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <UserCircle className="mx-auto mb-3 text-slate-400" size={42} />
        <h3 className="font-semibold text-slate-900">
          Profile unavailable
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          {errorMessage || 'We could not retrieve your account information.'}
        </p>

        <button
          onClick={() => {
            setIsLoading(true);
            void loadProfile();
          }}
          className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Try Again
        </button>
      </div>
    );
  }

  const initials = profile.fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const memberSince = new Date(profile.createdAt).toLocaleDateString(
    'en-US',
    {
      month: 'long',
      year: 'numeric',
    },
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">

      {/* Page Heading */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          My Profile
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          View and manage your personal account information.
        </p>
      </div>

      {/* Feedback Messages */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <ShieldCheck size={18} />
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">

        {/* Profile Summary */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="h-24 bg-slate-900" />

          <div className="px-6 pb-6">
            <div className="-mt-12 flex justify-center">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-100 text-2xl font-semibold text-slate-700 shadow-sm">
                {profile.profilePictureUrl ? (
                  <img
                    src={profile.profilePictureUrl}
                    alt={`${profile.fullName}'s profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || <UserCircle size={42} />
                )}
              </div>
            </div>

            <div className="mt-4 text-center">
              <h3 className="text-lg font-semibold text-slate-900">
                {profile.fullName}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {profile.email}
              </p>

              <span className="mt-3 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                {profile.role} account
              </span>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePictureUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || isRemoving}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                <Camera size={17} />
                {isUploading ? 'Uploading...' : 'Change Profile Picture'}
              </button>

              {profile.profilePictureUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemovePicture()}
                  disabled={isRemoving || isUploading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {isRemoving ? 'Removing...' : 'Remove Picture'}
                </button>
              )}

              <p className="text-center text-xs text-slate-400">
                JPG, PNG or WebP. Maximum file size: 5 MB.
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <CalendarDays size={17} />
                </div>
                <div>
                  <p className="text-xs text-slate-400">
                    Member since
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {memberSince}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Information */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5 sm:px-8">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Personal Information
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Your basic account details.
              </p>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Pencil size={15} />
                Edit Profile
              </button>
            )}
          </div>

          <div className="space-y-6 p-6 sm:p-8">

            {/* Full Name */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <UserRound size={16} className="text-slate-400" />
                Full Name
              </label>

              {isEditing ? (
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  maxLength={100}
                  placeholder="Enter your full name"
                  className="w-full max-w-xl rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
                />
              ) : (
                <p className="max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
                  {profile.fullName}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <Mail size={16} className="text-slate-400" />
                Email Address
              </label>

              <p className="max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {profile.email}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Your email address cannot currently be changed.
              </p>
            </div>

            {/* Account Type */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <ShieldCheck size={16} className="text-slate-400" />
                Account Type
              </label>

              <p className="max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm capitalize text-slate-700">
                {profile.role}
              </p>
            </div>

            {/* Account ID */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Account ID
              </label>

              <p className="max-w-xl break-all rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-500">
                {profile.id}
              </p>
            </div>

            {/* Edit Actions */}
            {isEditing && (
              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-6">
                <button
                  type="button"
                  onClick={() => void handleUpdate()}
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  <Save size={16} />
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>

                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
