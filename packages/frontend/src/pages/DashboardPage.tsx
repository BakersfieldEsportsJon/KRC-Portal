import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Users, Clock, AlertTriangle, LogIn } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useDashboard } from '../hooks/useDashboard';
import { useClients } from '../hooks/useClients';
import { useCreateCheckIn } from '../hooks/useCheckIns';
import Card from '../components/ui/Card';
import Table, { type Column } from '../components/ui/Table';
import SearchInput from '../components/ui/SearchInput';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import type { CheckIn, Client } from '../types';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data: stats, isLoading } = useDashboard();
  const [clientSearch, setClientSearch] = useState('');
  const { data: clientResults } = useClients({ search: clientSearch, limit: 5 });
  const createCheckIn = useCreateCheckIn();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const handleQuickCheckIn = async (client: Client) => {
    try {
      await createCheckIn.mutateAsync({ clientId: client.id, type: 'DAILY' });
      toast.success(`${client.firstName} ${client.lastName} checked in`);
      setClientSearch('');
      setSelectedClient(null);
    } catch {
      toast.error('Check-in failed');
    }
  };

  if (isLoading) {
    return <LoadingSpinner size="lg" />;
  }

  const statCards = [
    { label: "Today's Check-Ins", value: stats?.todayCheckIns ?? 0, icon: <Activity className="w-6 h-6" />, color: 'text-krc-red' },
    { label: 'Active Clients', value: stats?.activeClients ?? 0, icon: <Users className="w-6 h-6" />, color: 'text-blue-600' },
    { label: 'Currently Here', value: stats?.currentlyHere ?? 0, icon: <Clock className="w-6 h-6" />, color: 'text-krc-success' },
    { label: 'Inactivity Alerts', value: stats?.inactivityAlerts?.length ?? 0, icon: <AlertTriangle className="w-6 h-6" />, color: 'text-krc-warning' },
  ];

  const recentColumns: Column<CheckIn>[] = [
    {
      header: 'Client',
      render: (row) => `${row.client?.firstName ?? ''} ${row.client?.lastName ?? ''}`,
    },
    {
      header: 'Type',
      accessor: 'type',
    },
    {
      header: 'Time',
      render: (row) => format(new Date(row.checkInTime), 'h:mm a'),
    },
    {
      header: 'Status',
      render: (row) => (
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${row.status === 'CHECKED_IN' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
          {row.status === 'CHECKED_IN' ? 'Here' : 'Checked Out'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-krc-black">Dashboard</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-3xl font-bold mt-1">{stat.value}</p>
              </div>
              <div className={`${stat.color} opacity-80`}>{stat.icon}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Check-In */}
        <Card title="Quick Check-In" className="lg:col-span-1">
          <div className="space-y-3">
            <SearchInput
              value={clientSearch}
              onChange={setClientSearch}
              placeholder="Search client name..."
            />
            {clientSearch && clientResults?.data && clientResults.data.length > 0 && (
              <div className="border border-gray-200 rounded-lg divide-y">
                {clientResults.data.map((client) => (
                  <button
                    key={client.id}
                    onClick={() => setSelectedClient(client)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center justify-between"
                  >
                    <span className="text-sm font-medium">{client.firstName} {client.lastName}</span>
                    {selectedClient?.id === client.id && (
                      <Button
                        size="sm"
                        loading={createCheckIn.isPending}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickCheckIn(client);
                        }}
                      >
                        <LogIn className="w-4 h-4 mr-1" />
                        Check In
                      </Button>
                    )}
                  </button>
                ))}
              </div>
            )}
            {clientSearch && clientResults?.data && clientResults.data.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-3">No clients found</p>
            )}
          </div>
        </Card>

        {/* Recent Check-Ins */}
        <Card title="Recent Check-Ins" className="lg:col-span-2">
          <Table columns={recentColumns} data={stats?.recentCheckIns ?? []} emptyMessage="No check-ins today" />
        </Card>
      </div>

      {/* Inactivity Alerts */}
      {stats?.inactivityAlerts && stats.inactivityAlerts.length > 0 && (
        <Card title="Inactivity Alerts">
          <div className="divide-y divide-gray-100">
            {stats.inactivityAlerts.map((client) => (
              <div
                key={client.id}
                className="flex items-center justify-between py-3 cursor-pointer hover:bg-gray-50 px-2 rounded-lg"
                onClick={() => navigate(`/clients/${client.id}`)}
              >
                <div>
                  <p className="font-medium text-sm">{client.firstName} {client.lastName}</p>
                  <p className="text-xs text-gray-500">
                    Last visit: {client.lastCheckIn ? formatDistanceToNow(new Date(client.lastCheckIn), { addSuffix: true }) : 'Never'}
                  </p>
                </div>
                <AlertTriangle className="w-4 h-4 text-krc-warning" />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
