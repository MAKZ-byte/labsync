import React, { useState } from 'react';
import { AlertCircle, Plus, Search, ShieldAlert, Trash2, X } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { UserRole } from '../types/models';

const ROLE_FILTERS: Array<'All' | UserRole> = ['All', 'Admin', 'Teacher', 'Lab Attendant', 'Student'];

export function UsersPage() {
  const {
    currentUser,
    users,
    loginAsRole,
    addUser,
    updateUserRole,
    toggleUserStatus,
    deleteUser,
  } = useLabSync();

  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  const [name, setName] = useState<string>('');
  const [universityId, setUniversityId] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [role, setRole] = useState<UserRole>('Student');
  const [department, setDepartment] = useState<string>('Computer Science');
  const [formError, setFormError] = useState<string>('');

  const isAdmin = currentUser?.role === 'Admin';

  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === 'All' || user.role === roleFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      user.name.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.universityId.toLowerCase().includes(q) ||
      user.department.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !universityId.trim() || !email.trim()) {
      setFormError('Please fill in Full Name, University ID, and Email.');
      return;
    }

    const result = addUser({
      name,
      universityId,
      email,
      role,
      department,
    });

    if (!result.valid) {
      setFormError(result.error ?? 'Could not create user.');
      return;
    }

    setName('');
    setUniversityId('');
    setEmail('');
    setRole('Student');
    setDepartment('Computer Science');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Role Notice if non-admin */}
      {!isAdmin && (
        <div className="bg-violet-50 border border-violet-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-violet-950">
            <ShieldAlert className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Read-only directory view ({currentUser?.role})</p>
              <p className="text-violet-800 mt-0.5">
                Only Admin accounts can add users, change roles, or suspend accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loginAsRole('Admin')}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg whitespace-nowrap self-start sm:self-auto"
          >
            Switch to Admin
          </button>
        </div>
      )}

      {/* Role Counts Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(['Admin', 'Teacher', 'Lab Attendant', 'Student'] as const).map((r) => {
          const count = users.filter((u) => u.role === r).length;
          const active = users.filter((u) => u.role === r && u.status === 'Active').length;
          return (
            <div key={r} className="bg-white border border-slate-200 rounded-xl p-4">
              <span className="text-xs font-medium text-slate-500">{r}s</span>
              <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">{count}</p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{active} active</p>
            </div>
          );
        })}
      </section>

      {/* Users Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {ROLE_FILTERS.map((rf) => (
              <button
                key={rf}
                type="button"
                onClick={() => setRoleFilter(rf)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  roleFilter === rf
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rf}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, ID, email..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add User</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">University ID</th>
                <th className="py-3 px-4">Name & Email</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-violet-900 whitespace-nowrap">
                    {user.universityId}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{user.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{user.email}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{user.department}</td>
                  <td className="py-3.5 px-4">
                    {isAdmin ? (
                      <select
                        aria-label={`Role for ${user.name}`}
                        value={user.role}
                        onChange={(e) => updateUserRole(user.id, e.target.value as UserRole)}
                        className="text-xs font-medium bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Teacher">Teacher</option>
                        <option value="Lab Attendant">Lab Attendant</option>
                        <option value="Student">Student</option>
                      </select>
                    ) : (
                      <span className="text-xs font-medium text-slate-800">{user.role}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={user.status} />
                  </td>
                  {isAdmin && (
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            toggleUserStatus(
                              user.id,
                              user.status === 'Active' ? 'Inactive' : 'Active'
                            )
                          }
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          {user.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={user.id === currentUser?.id}
                          onClick={() => deleteUser(user.id)}
                          title={
                            user.id === currentUser?.id
                              ? 'Cannot delete signed-in user'
                              : 'Delete user'
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Create University Account</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Kamran Siddiqui"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    University ID
                  </label>
                  <input
                    type="text"
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    placeholder="FAC-2104"
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-600"
                  >
                    <option value="Student">Student</option>
                    <option value="Teacher">Teacher</option>
                    <option value="Lab Attendant">Lab Attendant</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  University Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kamran.s@university.edu"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-2.5 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
