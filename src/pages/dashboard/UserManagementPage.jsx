import { useState, useEffect, useCallback } from 'react';
import Layout from '../../components/Layout';
import { FaUsers, FaUserCheck, FaUserClock, FaUserTimes, FaSearch, FaCheck, FaTimes, FaUserShield } from 'react-icons/fa';
import dayjs from 'dayjs';
import useToastStore from '../../stores/useToastStore';
import api from '../../services/api';

const UserManagementPage = () => {
  const { success, error: showError } = useToastStore();

  const [activeTab, setActiveTab] = useState('all');
  const [users, setUsers]           = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [counts, setCounts]         = useState({ total: 0, active: 0, inactive: 0, pending: 0 });
  const [isLoading, setIsLoading]   = useState(true);
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  // ✅ FIX: fetch all users + pending separately
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;

      const [allRes, pendingRes] = await Promise.all([
        api.get('/users', { params }),
        api.get('/users/pending'),
      ]);

      if (allRes.data.success) {
        setUsers(allRes.data.data || []);
        // ✅ Use counts from backend
        if (allRes.data.counts) {
          setCounts(allRes.data.counts);
        } else {
          // Fallback: calculate from data
          const all = allRes.data.data || [];
          setCounts({
            total:    allRes.data.pagination?.totalItems || all.length,
            active:   all.filter(u => u.status === 'ACTIVE' && u.isVerified).length,
            inactive: all.filter(u => u.status !== 'ACTIVE').length,
            pending:  pendingRes.data.data?.length || 0,
          });
        }
      }

      if (pendingRes.data.success) {
        setPendingUsers(pendingRes.data.data || []);
        // Update pending count
        setCounts(prev => ({ ...prev, pending: pendingRes.data.data?.length || 0 }));
      }
    } catch (err) {
      showError('Failed to load users');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Approve user
  const handleApprove = async (userId, userName) => {
    setActionLoading(userId + '_approve');
    try {
      await api.post(`/users/${userId}/approve`);
      success(`✅ ${userName} approved successfully`);
      fetchData(); // refresh
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to approve user');
    } finally {
      setActionLoading(null);
    }
  };

  // Reject user
  const handleReject = async (userId, userName) => {
    const reason = window.prompt(`Reason for rejecting ${userName}?`);
    if (reason === null) return; // cancelled
    setActionLoading(userId + '_reject');
    try {
      await api.post(`/users/${userId}/reject`, { reason });
      success(`User ${userName} rejected`);
      fetchData();
    } catch (err) {
      showError('Failed to reject user');
    } finally {
      setActionLoading(null);
    }
  };

  // Activate / Deactivate
  const handleToggleStatus = async (userId, currentStatus, userName) => {
    const endpoint = currentStatus === 'ACTIVE' ? `/users/${userId}/deactivate` : `/users/${userId}/activate`;
    setActionLoading(userId + '_status');
    try {
      await api.patch(endpoint);
      success(`${userName} ${currentStatus === 'ACTIVE' ? 'deactivated' : 'activated'}`);
      fetchData();
    } catch (err) {
      showError('Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  // Filter users for display
  const filteredUsers = users.filter(u => {
    const q = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.employeeId?.toLowerCase().includes(q)
    );
  });

  const activeUsers   = filteredUsers.filter(u => u.status === 'ACTIVE' && u.isVerified);
  const inactiveUsers = filteredUsers.filter(u => u.status !== 'ACTIVE' || !u.isVerified);

  const displayUsers = activeTab === 'all'     ? filteredUsers
                     : activeTab === 'pending' ? pendingUsers
                     : activeTab === 'active'  ? activeUsers
                     : inactiveUsers;

  const getRoleBadge = (role) => {
    const map = {
      SUPERADMIN: 'bg-purple-100 text-purple-800',
      ADMIN:      'bg-blue-100 text-blue-800',
      USER:       'bg-gray-100 text-gray-700',
    };
    return map[role] || map.USER;
  };

  const getStatusBadge = (user) => {
    if (!user.isVerified && !user.rejectedAt) return 'bg-yellow-100 text-yellow-800';
    if (user.rejectedAt) return 'bg-red-100 text-red-800';
    if (user.status === 'ACTIVE') return 'bg-green-100 text-green-800';
    return 'bg-gray-100 text-gray-600';
  };

  const getStatusLabel = (user) => {
    if (!user.isVerified && !user.rejectedAt) return 'Pending';
    if (user.rejectedAt) return 'Rejected';
    if (user.status === 'ACTIVE') return 'Active';
    return 'Inactive';
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FaUsers className="text-blue-600" /> User Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage user access, roles, and permissions</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-blue-200 p-4">
            <div className="text-gray-500 text-sm">Total Users</div>
            <div className="text-3xl font-bold text-gray-800">{counts.total}</div>
          </div>
          <div className="bg-white rounded-xl border border-yellow-200 p-4">
            <div className="text-gray-500 text-sm">Pending Requests</div>
            <div className="text-3xl font-bold text-yellow-600">{counts.pending}</div>
          </div>
          <div className="bg-white rounded-xl border border-green-200 p-4">
            <div className="text-gray-500 text-sm">Active Users</div>
            <div className="text-3xl font-bold text-green-600">{counts.active}</div>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-4">
            <div className="text-gray-500 text-sm">Inactive Users</div>
            <div className="text-3xl font-bold text-red-500">{counts.inactive}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex border-b border-gray-200">
            {[
              { key: 'all',      label: `All Users (${counts.total})` },
              { key: 'pending',  label: `Pending Requests (${counts.pending})`, alert: counts.pending > 0 },
              { key: 'active',   label: `Active (${counts.active})` },
              { key: 'inactive', label: `Inactive (${counts.inactive})` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors relative ${
                  activeTab === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {tab.alert && (
                  <span className="ml-1 inline-flex items-center justify-center w-4 h-4 bg-red-500 text-white text-xs rounded-full">
                    !
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search & Filter */}
          <div className="p-4 border-b border-gray-100 flex gap-3">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="text"
                placeholder="Search by name, email, or employee ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
            >
              <option value="">All Roles</option>
              <option value="SUPERADMIN">Super Admin</option>
              <option value="ADMIN">Admin</option>
              <option value="USER">User</option>
            </select>
          </div>

          {/* User List */}
          <div className="divide-y divide-gray-100">
            {isLoading ? (
              <div className="py-16 text-center text-gray-400">Loading users...</div>
            ) : displayUsers.length === 0 ? (
              <div className="py-16 text-center">
                <FaUsers className="mx-auto text-4xl text-gray-300 mb-3" />
                <div className="text-gray-500">
                  {activeTab === 'pending' ? 'No pending approval requests' : 'No users found'}
                </div>
              </div>
            ) : (
              displayUsers.map(user => (
                <div key={user._id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-blue-700 font-bold text-sm">
                        {user.name?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-800">{user.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getRoleBadge(user.role)}`}>
                          {user.role}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusBadge(user)}`}>
                          {getStatusLabel(user)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 truncate">
                        {user.email} • ID: {user.employeeId}
                      </div>
                      {user.division && (
                        <div className="text-xs text-gray-400">{user.division} — {user.designation}</div>
                      )}
                      <div className="text-xs text-gray-400">
                        Registered: {dayjs(user.createdAt).format('DD MMM YYYY, HH:mm')}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                    {/* Pending approval actions */}
                    {!user.isVerified && !user.rejectedAt && (
                      <>
                        <button
                          onClick={() => handleApprove(user._id, user.name)}
                          disabled={actionLoading === user._id + '_approve'}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                        >
                          <FaCheck /> {actionLoading === user._id + '_approve' ? 'Approving...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleReject(user._id, user.name)}
                          disabled={actionLoading === user._id + '_reject'}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                        >
                          <FaTimes /> Reject
                        </button>
                      </>
                    )}

                    {/* Active/Inactive toggle for verified users */}
                    {user.isVerified && (
                      <button
                        onClick={() => handleToggleStatus(user._id, user.status, user.name)}
                        disabled={actionLoading === user._id + '_status'}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 ${
                          user.status === 'ACTIVE'
                            ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default UserManagementPage;
