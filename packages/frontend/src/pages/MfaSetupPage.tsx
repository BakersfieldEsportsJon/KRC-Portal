import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

export default function MfaSetupPage() {
  const navigate = useNavigate();
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const setup = async () => {
      try {
        const { data } = await api.post('/auth/mfa/setup');
        setQrCode(data.qrCode);
        setSecret(data.secret);
      } catch {
        toast.error('Failed to initialize MFA setup');
      } finally {
        setLoading(false);
      }
    };
    setup();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (token.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setVerifying(true);
    try {
      await api.post('/auth/mfa/confirm-setup', { token });
      toast.success('MFA enabled successfully');
      navigate('/dashboard');
    } catch {
      toast.error('Invalid code. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-krc-black">Set Up Two-Factor Authentication</h1>
          <p className="text-gray-500 mt-1">Scan the QR code with your authenticator app</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          {qrCode && (
            <div className="flex justify-center">
              <img src={qrCode} alt="MFA QR Code" className="w-48 h-48" />
            </div>
          )}

          {secret && (
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Or enter this code manually:</p>
              <code className="text-sm font-mono bg-gray-100 px-3 py-1.5 rounded-lg select-all">{secret}</code>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Verification Code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit code"
              autoFocus
            />
            <Button type="submit" loading={verifying} className="w-full">
              Verify and Enable
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
