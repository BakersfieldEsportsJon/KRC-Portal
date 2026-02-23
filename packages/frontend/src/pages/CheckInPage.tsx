import { useState } from 'react';
import { ClipboardCheck, LogOut } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useClients } from '../hooks/useClients';
import { useActiveCheckIns, useCreateCheckIn, useCheckout } from '../hooks/useCheckIns';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import SearchInput from '../components/ui/SearchInput';
import Table, { type Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import type { CheckIn, Client, CheckInType } from '../types';
import toast from 'react-hot-toast';

export default function CheckInPage() {
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [checkInType, setCheckInType] = useState<CheckInType>('DAILY');
  const [notes, setNotes] = useState('');

  const { data: clientResults } = useClients({ search: clientSearch, limit: 8 });
  const { data: activeCheckIns, isLoading: activeLoading } = useActiveCheckIns();
  const createCheckIn = useCreateCheckIn();
  const checkout = useCheckout();

  const handleCheckIn = async () => {
    if (!selectedClient) {
      toast.error('Please select a client');
      return;
    }
    try {
      await createCheckIn.mutateAsync({
        clientId: selectedClient.id,
        type: checkInType,
        notes: notes || undefined,
      });
      toast.success(`${selectedClient.firstName} ${selectedClient.lastName} checked in`);
      setSelectedClient(null);
      setClientSearch('');
      setNotes('');
      setCheckInType('DAILY');
    } catch {
      toast.error('Check-in failed');
    }
  };

  const handleCheckout = async (id: string) => {
    try {
      await checkout.mutateAsync({ id });
      toast.success('Checked out successfully');
    } catch {
      toast.error('Checkout failed');
    }
  };

  const activeColumns: Column<CheckIn>[] = [
    {
      header: 'Client',
      render: (row) => (
        <span className="font-medium">
          {row.client?.firstName ?? ''} {row.client?.lastName ?? ''}
        </span>
      ),
    },
    {
      header: 'Type',
      render: (row) => <Badge variant="info">{row.type}</Badge>,
    },
    {
      header: 'Check-In Time',
      render: (row) => format(new Date(row.checkInTime), 'h:mm a'),
    },
    {
      header: 'Duration',
      render: (row) => formatDistanceToNow(new Date(row.checkInTime)),
    },
    {
      header: 'Actions',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            handleCheckout(row.id);
          }}
          loading={checkout.isPending}
        >
          <LogOut className="w-4 h-4 mr-1" />
          Check Out
        </Button>
      ),
    },
  ];

  const checkInTypes: { value: CheckInType; label: string }[] = [
    { value: 'DAILY', label: 'Daily' },
    { value: 'EVENT', label: 'Event' },
    { value: 'APPOINTMENT', label: 'Appointment' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-krc-black">Check-In</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* New Check-In */}
        <Card title="New Check-In" className="lg:col-span-1">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search Client</label>
              <SearchInput
                value={clientSearch}
                onChange={(val) => {
                  setClientSearch(val);
                  if (!val) setSelectedClient(null);
                }}
                placeholder="Type client name..."
              />
            </div>

            {clientSearch && !selectedClient && clientResults?.data && (
              <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto divide-y">
                {clientResults.data.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-3">No clients found</p>
                ) : (
                  clientResults.data.map((client) => (
                    <button
                      key={client.id}
                      onClick={() => {
                        setSelectedClient(client);
                        setClientSearch(`${client.firstName} ${client.lastName}`);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm"
                    >
                      <span className="font-medium">{client.firstName} {client.lastName}</span>
                      {client.phone && <span className="text-gray-400 ml-2">{client.phone}</span>}
                    </button>
                  ))
                )}
              </div>
            )}

            {selectedClient && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm font-medium">{selectedClient.firstName} {selectedClient.lastName}</p>
                <p className="text-xs text-gray-500">DOB: {format(new Date(selectedClient.dateOfBirth), 'MM/dd/yyyy')}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Check-In Type</label>
              <div className="flex gap-2">
                {checkInTypes.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setCheckInType(t.value)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      checkInType === t.value
                        ? 'border-krc-red bg-krc-red text-white'
                        : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes..."
                className="input-field"
                rows={3}
              />
            </div>

            <Button onClick={handleCheckIn} loading={createCheckIn.isPending} className="w-full" disabled={!selectedClient}>
              <ClipboardCheck className="w-4 h-4 mr-2" />
              Check In
            </Button>
          </div>
        </Card>

        {/* Active Check-Ins */}
        <Card title="Currently Checked In" className="lg:col-span-2">
          <Table
            columns={activeColumns}
            data={activeCheckIns ?? []}
            loading={activeLoading}
            emptyMessage="No one is currently checked in"
          />
        </Card>
      </div>
    </div>
  );
}
