import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useSettings, useUpdateSetting } from '../hooks/useSettings';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

interface SettingField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'textarea';
  description?: string;
}

const SETTING_FIELDS: SettingField[] = [
  { key: 'org_name', label: 'Organization Name', type: 'text', description: 'The name of your organization displayed throughout the application.' },
  { key: 'inactivity_threshold_days', label: 'Inactivity Threshold (days)', type: 'number', description: 'Number of days without a check-in before a client is flagged as inactive.' },
  { key: 'sms_inactivity_template', label: 'SMS Inactivity Template', type: 'textarea', description: 'SMS message template for inactivity alerts. Available variables: {firstName}, {orgName}' },
];

export default function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const updateSetting = useUpdateSetting();
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      const mapped: Record<string, string> = {};
      settings.forEach((s) => { mapped[s.key] = s.value; });
      setValues(mapped);
    }
  }, [settings]);

  const handleSave = async (key: string) => {
    setSaving(key);
    try {
      await updateSetting.mutateAsync({ key, value: values[key] || '' });
      toast.success('Setting saved');
    } catch {
      toast.error('Failed to save setting');
    } finally {
      setSaving(null);
    }
  };

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-krc-black">Settings</h1>

      {SETTING_FIELDS.map((field) => (
        <Card key={field.key}>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">{field.label}</label>
              {field.description && (
                <p className="text-xs text-gray-500 mt-0.5">{field.description}</p>
              )}
            </div>

            {field.type === 'textarea' ? (
              <textarea
                value={values[field.key] || ''}
                onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                className="input-field"
                rows={4}
              />
            ) : (
              <input
                type={field.type}
                value={values[field.key] || ''}
                onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                className="input-field max-w-md"
                min={field.type === 'number' ? 1 : undefined}
              />
            )}

            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => handleSave(field.key)}
                loading={saving === field.key}
              >
                <Save className="w-4 h-4 mr-1" />
                Save
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
