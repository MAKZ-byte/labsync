import React, { useState } from 'react';
import { ArrowRight, BookOpen, Lock, ShieldCheck, UserCheck, Wrench } from 'lucide-react';
import { useLabSync } from '../context/LabSyncContext';
import { UserRole } from '../types/models';

interface RoleOption {
  role: UserRole;
  title: string;
  description: string;
  demoEmail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    role: 'Admin',
    title: 'Admin',
    description: 'Full control over lab schedules, approvals, reports, and user accounts.',
    demoEmail: 'elena.vance@university.edu',
    icon: ShieldCheck,
  },
  {
    role: 'Teacher',
    title: 'Teacher',
    description: 'Reserve laboratories for classes, mark student attendance, and view reports.',
    demoEmail: 'tariq.mahmood@university.edu',
    icon: BookOpen,
  },
  {
    role: 'Lab Attendant',
    title: 'Lab Attendant',
    description: 'Monitor room readiness, manage computers/chairs/multimedia, and log repairs.',
    demoEmail: 'bilal.qureshi@university.edu',
    icon: Wrench,
  },
  {
    role: 'Student',
    title: 'Student',
    description: 'Inspect weekly lab availability, request group sessions, and check attendance.',
    demoEmail: 'maryam.y@student.university.edu',
    icon: UserCheck,
  },
];

export function LoginPage() {
  const { loginAsRole } = useLabSync();
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');
  const [email, setEmail] = useState<string>(ROLE_OPTIONS[0].demoEmail);
  const [password, setPassword] = useState<string>('labsync-demo');
  const [error, setError] = useState<string>('');

  const handleSelectRole = (option: RoleOption) => {
    setSelectedRole(option.role);
    setEmail(option.demoEmail);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid university email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    setError('');
    loginAsRole(selectedRole, email);
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Left Institutional Column */}
        <div className="lg:col-span-5 bg-violet-900 text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 text-white shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="w-5 h-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="12" rx="2" />
                  <path d="M8 20h8" />
                  <path d="M12 16v4" />
                  <path d="M7 9h2l1.5 2 2-4 1.5 2H17" />
                </svg>
              </span>
              <span className="text-xl font-semibold tracking-tight">LabSync</span>
            </div>

            <h1 className="mt-8 text-2xl sm:text-3xl font-semibold tracking-tight text-balance leading-snug">
              University Laboratory Management Portal
            </h1>
            <p className="mt-3 text-sm text-violet-100 leading-relaxed">
              Coordinate campus computer labs, weekly class timetables, conflict-free reservations,
              student attendance, and hardware inventory from one structured workspace.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/15 space-y-2 text-xs text-violet-200">
            <p className="font-medium text-white">Campus Facilities Included</p>
            <p>Lab A-101 · Microprocessor & 8086 Assembly</p>
            <p>Lab B-204 · Software Engineering & Database</p>
            <p>Lab C-108 · AI & Data Systems</p>
            <p>Lab D-302 · Multimedia Studio</p>
            <p>Lab E-105 · Networking & IoT</p>
          </div>
        </div>

        {/* Right Sign-In Column */}
        <div className="lg:col-span-7 p-8 sm:p-10">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Sign in to your account</h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose your university role to preview role-tailored credentials and enter the portal.
            </p>
          </div>

          {/* 4 Role Selector Cards */}
          <div className="mt-6">
            <span className="block text-xs font-medium text-slate-600 mb-2.5">
              Select Account Role
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = selectedRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleSelectRole(item)}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-violet-700 bg-violet-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-violet-700' : 'text-slate-400'
                        }`}
                      />
                      <span
                        className={`text-sm font-semibold ${
                          active ? 'text-violet-950' : 'text-slate-800'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600 focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 pr-10 focus:outline-none focus:ring-2 focus:ring-violet-600 focus:border-transparent"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" aria-hidden="true" />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-slate-500">
                Prototype mode · Credentials are pre-filled for demo
              </p>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Enter as {selectedRole}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
