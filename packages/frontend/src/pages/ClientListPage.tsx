import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';
import { useClients, useCreateClient } from '../hooks/useClients';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/ui/Card';
import Table, { type Column } from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import SearchInput from '../components/ui/SearchInput';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import type { Client } from '../types';
import toast from 'react-hot-toast';

export default function ClientListPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const { data, isLoading } = useClients({ page, limit: 20, search });
  const createClient = useCreateClient();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    phone: '',
    email: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    guardianName: '',
    guardianPhone: '',
    serviceCoordinator: '',
    scPhone: '',
    scEmail: '',
    notes: '',
  });

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCreate = async () => {
    if (!form.firstName || !form.lastName || !form.dateOfBirth) {
      toast.error('First name, last name, and date of birth are required');
      return;
    }
    try {
      await createClient.mutateAsync(form);
      toast.success('Client created');
      setShowAdd(false);
      setForm({
        firstName: '', lastName: '', dateOfBirth: '', phone: '', email: '',
        address: '', emergencyContactName: '', emergencyContactPhone: '',
        guardianName: '', guardianPhone: '', serviceCoordinator: '',
        scPhone: '', scEmail: '', notes: '',
      });
    } catch {
      toast.error('Failed to create client');
    }
  };

  const columns: Column<Client>[] = [
    {
      header: 'Name',
      render: (row) => (
        <span className="font-medium">{row.firstName} {row.lastName}</span>
      ),
    },
    {
      header: 'DOB',
      render: (row) => format(new Date(row.dateOfBirth), 'MM/dd/yyyy'),
    },
    {
      header: 'Phone',
      render: (row) => row.phone || '-',
    },
    {
      header: 'Last Check-In',
      render: (row) => row.lastCheckIn ? format(new Date(row.lastCheckIn), 'MM/dd/yyyy h:mm a') : 'Never',
    },
    {
      header: 'Status',
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'danger'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-krc-black">Clients</h1>
        {isAdmin && (
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Client
          </Button>
        )}
      </div>

      <Card>
        <div className="mb-4">
          <SearchInput value={search} onChange={handleSearchChange} placeholder="Search clients..." />
        </div>
        <Table
          columns={columns}
          data={data?.data ?? []}
          loading={isLoading}
          onRowClick={(row) => navigate(`/clients/${row.id}`)}
          emptyMessage="No clients found"
        />
        {data?.pagination && (
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        )}
      </Card>

      {/* Add Client Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Client" maxWidth="max-w-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
          <Input label="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
          <Input label="Date of Birth" type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} required />
          <Input label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Input label="Emergency Contact Name" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
          <Input label="Emergency Contact Phone" type="tel" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
          <Input label="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
          <Input label="Guardian Phone" type="tel" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
          <Input label="Service Coordinator" value={form.serviceCoordinator} onChange={(e) => setForm({ ...form, serviceCoordinator: e.target.value })} />
          <Input label="SC Phone" type="tel" value={form.scPhone} onChange={(e) => setForm({ ...form, scPhone: e.target.value })} />
          <Input label="SC Email" type="email" value={form.scEmail} onChange={(e) => setForm({ ...form, scEmail: e.target.value })} />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field"
              rows={3}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          <Button onClick={handleCreate} loading={createClient.isPending}>Create Client</Button>
        </div>
      </Modal>
    </div>
  );
}
