import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Download, Upload, Lock, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { useClient, useUpdateClient } from '../hooks/useClients';
import { useCheckIns } from '../hooks/useCheckIns';
import { useNotes, useCreateNote, useUpdateNote, useDeleteNote } from '../hooks/useNotes';
import { useFaceSheets, useUploadFaceSheet, useDeleteFaceSheet, downloadFaceSheet } from '../hooks/useFaceSheets';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import Table, { type Column } from '../components/ui/Table';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import type { CheckIn, ClientNote, FaceSheet } from '../types';
import toast from 'react-hot-toast';

type TabType = 'overview' | 'checkins' | 'notes' | 'facesheets';

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const { data: client, isLoading } = useClient(id!);

  if (isLoading) return <LoadingSpinner size="lg" />;
  if (!client) return <div className="text-center py-12 text-gray-500">Client not found</div>;

  const tabs: { key: TabType; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'checkins', label: 'Check-Ins' },
    { key: 'notes', label: 'Notes' },
    { key: 'facesheets', label: 'Face Sheets' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/clients')} className="p-2 rounded-lg hover:bg-gray-200">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-krc-black">
            {client.firstName} {client.lastName}
          </h1>
          <p className="text-sm text-gray-500">Client Details</p>
        </div>
        <Badge variant={client.isActive ? 'success' : 'danger'}>
          {client.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-krc-red text-krc-red'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && <OverviewTab client={client} isAdmin={isAdmin} />}
      {activeTab === 'checkins' && <CheckInsTab clientId={id!} />}
      {activeTab === 'notes' && <NotesTab clientId={id!} isAdmin={isAdmin} />}
      {activeTab === 'facesheets' && <FaceSheetsTab clientId={id!} isAdmin={isAdmin} />}
    </div>
  );
}

function OverviewTab({ client, isAdmin }: { client: NonNullable<ReturnType<typeof useClient>['data']>; isAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const updateClient = useUpdateClient();
  const [form, setForm] = useState({
    firstName: client.firstName,
    lastName: client.lastName,
    dateOfBirth: client.dateOfBirth.split('T')[0],
    phone: client.phone || '',
    email: client.email || '',
    address: client.address || '',
    emergencyContactName: client.emergencyContactName || '',
    emergencyContactPhone: client.emergencyContactPhone || '',
    guardianName: client.guardianName || '',
    guardianPhone: client.guardianPhone || '',
    serviceCoordinator: client.serviceCoordinator || '',
    scPhone: client.scPhone || '',
    scEmail: client.scEmail || '',
    notes: client.notes || '',
  });

  const handleSave = async () => {
    try {
      await updateClient.mutateAsync({ id: client.id, ...form });
      toast.success('Client updated');
      setEditing(false);
    } catch {
      toast.error('Failed to update client');
    }
  };

  const infoFields = [
    { label: 'Date of Birth', value: format(new Date(client.dateOfBirth), 'MM/dd/yyyy') },
    { label: 'Phone', value: client.phone || '-' },
    { label: 'Email', value: client.email || '-' },
    { label: 'Address', value: client.address || '-' },
    { label: 'Emergency Contact', value: client.emergencyContactName ? `${client.emergencyContactName} (${client.emergencyContactPhone || '-'})` : '-' },
    { label: 'Guardian', value: client.guardianName ? `${client.guardianName} (${client.guardianPhone || '-'})` : '-' },
    { label: 'Service Coordinator', value: client.serviceCoordinator || '-' },
    { label: 'SC Contact', value: client.scPhone || client.scEmail ? `${client.scPhone || ''} ${client.scEmail || ''}`.trim() : '-' },
    { label: 'Last Check-In', value: client.lastCheckIn ? format(new Date(client.lastCheckIn), 'MM/dd/yyyy h:mm a') : 'Never' },
    { label: 'SMS Opt-Out', value: client.smsOptOut ? 'Yes' : 'No' },
  ];

  return (
    <>
      <Card
        title="Client Information"
        actions={
          isAdmin && !editing ? (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
          ) : undefined
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {infoFields.map((field) => (
            <div key={field.label}>
              <p className="text-xs text-gray-500 uppercase tracking-wide">{field.label}</p>
              <p className="text-sm font-medium mt-0.5">{field.value}</p>
            </div>
          ))}
        </div>
        {client.notes && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Notes</p>
            <p className="text-sm mt-0.5">{client.notes}</p>
          </div>
        )}
      </Card>

      {/* Edit Modal */}
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit Client" maxWidth="max-w-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          <Input label="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          <Input label="Date of Birth" type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
          <Input label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Input label="Emergency Contact" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
          <Input label="Emergency Phone" type="tel" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
          <Input label="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
          <Input label="Guardian Phone" type="tel" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
          <Input label="Service Coordinator" value={form.serviceCoordinator} onChange={(e) => setForm({ ...form, serviceCoordinator: e.target.value })} />
          <Input label="SC Phone" type="tel" value={form.scPhone} onChange={(e) => setForm({ ...form, scPhone: e.target.value })} />
          <Input label="SC Email" type="email" value={form.scEmail} onChange={(e) => setForm({ ...form, scEmail: e.target.value })} />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" rows={3} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={updateClient.isPending}>Save Changes</Button>
        </div>
      </Modal>
    </>
  );
}

function CheckInsTab({ clientId }: { clientId: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useCheckIns({ clientId, page, limit: 20 });

  const columns: Column<CheckIn>[] = [
    { header: 'Date', render: (row) => format(new Date(row.checkInTime), 'MM/dd/yyyy') },
    { header: 'Check-In Time', render: (row) => format(new Date(row.checkInTime), 'h:mm a') },
    { header: 'Check-Out Time', render: (row) => row.checkOutTime ? format(new Date(row.checkOutTime), 'h:mm a') : '-' },
    { header: 'Type', accessor: 'type' },
    {
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'CHECKED_IN' ? 'success' : row.status === 'CHECKED_OUT' ? 'default' : 'danger'}>
          {row.status.replace('_', ' ')}
        </Badge>
      ),
    },
    { header: 'Notes', render: (row) => row.notes || '-' },
  ];

  return (
    <Card title="Check-In History">
      <Table columns={columns} data={data?.data ?? []} loading={isLoading} emptyMessage="No check-ins found" />
      {data?.pagination && <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />}
    </Card>
  );
}

function NotesTab({ clientId, isAdmin }: { clientId: string; isAdmin: boolean }) {
  const { data: notes, isLoading } = useNotes(clientId);
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const [newContent, setNewContent] = useState('');
  const [newConfidential, setNewConfidential] = useState(false);
  const [editingNote, setEditingNote] = useState<ClientNote | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editConfidential, setEditConfidential] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClientNote | null>(null);

  const handleAdd = async () => {
    if (!newContent.trim()) return;
    try {
      await createNote.mutateAsync({ clientId, content: newContent, isConfidential: newConfidential });
      toast.success('Note added');
      setNewContent('');
      setNewConfidential(false);
    } catch {
      toast.error('Failed to add note');
    }
  };

  const handleUpdate = async () => {
    if (!editingNote || !editContent.trim()) return;
    try {
      await updateNote.mutateAsync({ id: editingNote.id, clientId, content: editContent });
      toast.success('Note updated');
      setEditingNote(null);
    } catch {
      toast.error('Failed to update note');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteNote.mutateAsync({ id: deleteTarget.id, clientId });
      toast.success('Note deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete note');
    }
  };

  if (isLoading) return <LoadingSpinner />;

  const visibleNotes = notes?.filter((n) => !n.isConfidential || isAdmin) ?? [];

  return (
    <div className="space-y-4">
      {/* Add Note */}
      <Card title="Add Note">
        <div className="space-y-3">
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write a note..."
            className="input-field"
            rows={3}
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newConfidential}
                onChange={(e) => setNewConfidential(e.target.checked)}
                className="rounded border-gray-300 text-krc-red focus:ring-krc-red"
              />
              <Lock className="w-3.5 h-3.5 text-gray-400" />
              Confidential (admin only)
            </label>
            <Button onClick={handleAdd} loading={createNote.isPending} size="sm">
              <Plus className="w-4 h-4 mr-1" /> Add Note
            </Button>
          </div>
        </div>
      </Card>

      {/* Notes List */}
      {visibleNotes.length === 0 ? (
        <p className="text-center text-gray-500 py-8">No notes yet</p>
      ) : (
        visibleNotes.map((note) => (
          <Card key={note.id}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {note.isConfidential && (
                  <div className="flex items-center gap-1 mb-1">
                    <Lock className="w-3.5 h-3.5 text-krc-warning" />
                    <span className="text-xs text-krc-warning font-medium">Confidential</span>
                  </div>
                )}
                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {note.user ? `${note.user.firstName} ${note.user.lastName}` : 'Unknown'} -- {format(new Date(note.createdAt), 'MM/dd/yyyy h:mm a')}
                </p>
              </div>
              <div className="flex gap-1 ml-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingNote(note);
                    setEditContent(note.content);
                    setEditConfidential(note.isConfidential);
                  }}
                >
                  <Edit className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(note)}>
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                </Button>
              </div>
            </div>
          </Card>
        ))
      )}

      {/* Edit Modal */}
      <Modal open={!!editingNote} onClose={() => setEditingNote(null)} title="Edit Note">
        <div className="space-y-3">
          <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="input-field" rows={4} />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editConfidential}
              onChange={(e) => setEditConfidential(e.target.checked)}
              className="rounded border-gray-300 text-krc-red focus:ring-krc-red"
            />
            Confidential
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="secondary" onClick={() => setEditingNote(null)}>Cancel</Button>
          <Button onClick={handleUpdate} loading={updateNote.isPending}>Save</Button>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Note"
        message="Are you sure you want to delete this note? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deleteNote.isPending}
      />
    </div>
  );
}

function FaceSheetsTab({ clientId, isAdmin }: { clientId: string; isAdmin: boolean }) {
  const { data: faceSheets, isLoading } = useFaceSheets(clientId);
  const uploadFaceSheet = useUploadFaceSheet();
  const deleteFaceSheet = useDeleteFaceSheet();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<FaceSheet | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadFaceSheet.mutateAsync({ clientId, file });
      toast.success('Face sheet uploaded');
    } catch {
      toast.error('Failed to upload face sheet');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteFaceSheet.mutateAsync({ id: deleteTarget.id, clientId });
      toast.success('Face sheet deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete face sheet');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      <Card
        title="Face Sheets"
        actions={
          isAdmin ? (
            <>
              <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleUpload} />
              <Button size="sm" onClick={() => fileInputRef.current?.click()} loading={uploadFaceSheet.isPending}>
                <Upload className="w-4 h-4 mr-1" /> Upload
              </Button>
            </>
          ) : undefined
        }
      >
        {!faceSheets || faceSheets.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No face sheets uploaded</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {faceSheets.map((fs) => (
              <div key={fs.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{fs.fileName}</p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(fs.fileSize)} -- Uploaded {format(new Date(fs.createdAt), 'MM/dd/yyyy')}
                    {fs.uploadedBy ? ` by ${fs.uploadedBy.firstName} ${fs.uploadedBy.lastName}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => downloadFaceSheet(fs.id)}>
                    <Download className="w-4 h-4" />
                  </Button>
                  {isAdmin && (
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(fs)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Face Sheet"
        message={`Are you sure you want to delete "${deleteTarget?.fileName}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleteFaceSheet.isPending}
      />
    </div>
  );
}
