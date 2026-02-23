import { useState } from 'react';
import { Plus, Edit, UserX, KeyRound } from 'lucide-react';
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser, useResetMfa } from '../hooks/useUsers';
import Card from '../components/ui/Card';
import Table, { type Column } from '../components/ui/Table';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import type { User, Role } from '../types';
import toast from 'react-hot-toast';

export default function UserManagementPage() {
  const { data: users, isLoading } = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const resetMfa = useResetMfa();

  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [mfaResetTarget, setMfaResetTarget] = useState<User | null>(null);

  const [addForm, setAddForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'STAFF' as Role,
  });

  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    role: 'STAFF' as Role,
  });

  const handleCreate = async () => {
    if (!addForm.email || !addForm.password || !addForm.firstName || !addForm.lastName) {
      toast.error('All fields are required');
      return;
    }
    try {
      await createUser.mutateAsync(addForm);
      toast.success('User created');
      setShowAdd(false);
      setAddForm({ email: '', password: '', firstName: '', lastName: '', role: 'STAFF' });
    } catch {
      toast.error('Failed to create user');
    }
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    try {
      await updateUser.mutateAsync({ id: editUser.id, ...editForm });
      toast.success('User updated');
      setEditUser(null);
    } catch {
      toast.error('Failed to update user');
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await deleteUser.mutateAsync(deactivateTarget.id);
      toast.success('User deactivated');
      setDeactivateTarget(null);
    } catch {
      toast.error('Failed to deactivate user');
    }
  };

  const handleResetMfa = async () => {
    if (!mfaResetTarget) return;
    try {
      await resetMfa.mutateAsync(mfaResetTarget.id);
      toast.success('MFA reset');
      setMfaResetTarget(null);
    } catch {
      toast.error('Failed to reset MFA');
    }
  };

  const openEdit = (user: User) => {
    setEditUser(user);
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
    });
  };

  const columns: Column<User>[] = [
    {
      header: 'Name',
      render: (row) => <span className="font-medium">{row.firstName} {row.lastName}</span>,
    },
    { header: 'Email', accessor: 'email' },
    {
      header: 'Role',
      render: (row) => (
        <Badge variant={row.role === 'ADMIN' ? 'danger' : 'info'}>{row.role}</Badge>
      ),
    },
    {
      header: 'MFA',
      render: (row) => (
        <Badge variant={row.mfaEnabled ? 'success' : 'warning'}>
          {row.mfaEnabled ? 'Enabled' : 'Disabled'}
        </Badge>
      ),
    },
    {
      header: 'Status',
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'danger'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>
            <Edit className="w-4 h-4" />
          </Button>
          {row.isActive && (
            <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setDeactivateTarget(row); }}>
              <UserX className="w-4 h-4 text-red-500" />
            </Button>
          )}
          {row.mfaEnabled && (
            <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setMfaResetTarget(row); }}>
              <KeyRound className="w-4 h-4 text-krc-warning" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-krc-black">User Management</h1>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      <Card>
        <Table columns={columns} data={users ?? []} loading={isLoading} emptyMessage="No users found" />
      </Card>

      {/* Add User Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add User">
        <div className="space-y-4">
          <Input label="First Name" value={addForm.firstName} onChange={(e) => setAddForm({ ...addForm, firstName: e.target.value })} required />
          <Input label="Last Name" value={addForm.lastName} onChange={(e) => setAddForm({ ...addForm, lastName: e.target.value })} required />
          <Input label="Email" type="email" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} required />
          <Input label="Password" type="password" value={addForm.password} onChange={(e) => setAddForm({ ...addForm, password: e.target.value })} required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              value={addForm.role}
              onChange={(e) => setAddForm({ ...addForm, role: e.target.value as Role })}
              className="input-field"
            >
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          <Button onClick={handleCreate} loading={createUser.isPending}>Create User</Button>
        </div>
      </Modal>

      {/* Edit User Modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Edit User">
        <div className="space-y-4">
          <Input label="First Name" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
          <Input label="Last Name" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
          <Input label="Email" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}
              className="input-field"
            >
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setEditUser(null)}>Cancel</Button>
          <Button onClick={handleUpdate} loading={updateUser.isPending}>Save Changes</Button>
        </div>
      </Modal>

      {/* Deactivate Confirm */}
      <ConfirmDialog
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        title="Deactivate User"
        message={`Are you sure you want to deactivate ${deactivateTarget?.firstName} ${deactivateTarget?.lastName}? They will no longer be able to sign in.`}
        confirmLabel="Deactivate"
        danger
        loading={deleteUser.isPending}
      />

      {/* Reset MFA Confirm */}
      <ConfirmDialog
        open={!!mfaResetTarget}
        onClose={() => setMfaResetTarget(null)}
        onConfirm={handleResetMfa}
        title="Reset MFA"
        message={`Are you sure you want to reset MFA for ${mfaResetTarget?.firstName} ${mfaResetTarget?.lastName}? They will need to set up MFA again.`}
        confirmLabel="Reset MFA"
        loading={resetMfa.isPending}
      />
    </div>
  );
}
