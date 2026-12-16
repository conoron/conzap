import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  createVaultWithMasterPassword,
  deleteStoredVault,
  evaluatePasswordStrength,
  generateStrongPassword,
  hasStoredVault,
  isWebCryptoAvailable,
  rekeyVaultMasterPassword,
  sanitizeSafeHttpUrl,
  saveEncryptedVault,
  unlockVaultWithMasterPassword,
  type PasswordEntry,
} from '../services/passwordVault';

interface PasswordVaultProps {
  onBackToEditor: () => void;
}

const AUTO_LOCK_MS = 5 * 60 * 1000;

export const PasswordVault: React.FC<PasswordVaultProps> = ({ onBackToEditor }) => {
  const cryptoSupported = useMemo(() => isWebCryptoAvailable(), []);
  const [vaultExists, setVaultExists] = useState<boolean>(() => hasStoredVault());
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [entries, setEntries] = useState<PasswordEntry[]>([]);

  // Auth / Unlock state
  const [masterInput, setMasterInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [showMaster, setShowMaster] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  // Unlocked UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit Entry Form
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formLabel, setFormLabel] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Change Master Password modal/drawer
  const [showRekeyPanel, setShowRekeyPanel] = useState(false);
  const [rekeyCurrent, setRekeyCurrent] = useState('');
  const [rekeyNext, setRekeyNext] = useState('');
  const [rekeyConfirm, setRekeyConfirm] = useState('');
  const [rekeyError, setRekeyError] = useState<string | null>(null);
  const [rekeySuccess, setRekeySuccess] = useState<string | null>(null);

  const lockVault = () => {
    setCryptoKey(null);
    setEntries([]);
    setRevealedIds(new Set());
    setMasterInput('');
    setConfirmInput('');
    setAuthError(null);
    setIsFormOpen(false);
    setShowRekeyPanel(false);
  };

  // Inactivity auto-lock when unlocked
  useEffect(() => {
    if (!cryptoKey) return;
    let timer = window.setTimeout(lockVault, AUTO_LOCK_MS);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, AUTO_LOCK_MS);
    };
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('pointerdown', resetTimer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('pointerdown', resetTimer);
    };
  }, [cryptoKey]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? entries.filter(
          (e) =>
            e.label.toLowerCase().includes(q) ||
            e.username.toLowerCase().includes(q) ||
            e.url.toLowerCase().includes(q) ||
            e.notes.toLowerCase().includes(q)
        )
      : entries;
    return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [entries, searchQuery]);

  const setupStrength = useMemo(
    () => evaluatePasswordStrength(masterInput),
    [masterInput]
  );

  const formStrength = useMemo(
    () => evaluatePasswordStrength(formPassword),
    [formPassword]
  );

  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (masterInput.length < 8) {
      setAuthError('Master password must be at least 8 characters long.');
      return;
    }
    if (masterInput !== confirmInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setIsProcessing(true);
    try {
      const key = await createVaultWithMasterPassword(masterInput);
      setVaultExists(true);
      setCryptoKey(key);
      setEntries([]);
      setMasterInput('');
      setConfirmInput('');
    } catch {
      setAuthError('Could not initialize encrypted vault in this browser.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!masterInput) {
      setAuthError('Enter your master password to unlock.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await unlockVaultWithMasterPassword(masterInput);
      setCryptoKey(res.key);
      setEntries(res.entries);
      setMasterInput('');
      setConfirmResetStep(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'VAULT_MISSING') {
        setVaultExists(false);
        setAuthError('No vault found. Create a new master password.');
      } else {
        setAuthError('Incorrect master password. Please try again.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetVault = () => {
    deleteStoredVault();
    lockVault();
    setVaultExists(false);
    setConfirmResetStep(false);
  };

  const openNewEntryForm = () => {
    setEditingId(null);
    setFormLabel('');
    setFormUsername('');
    setFormPassword('');
    setFormUrl('');
    setFormNotes('');
    setShowFormPassword(false);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditEntryForm = (entry: PasswordEntry) => {
    setEditingId(entry.id);
    setFormLabel(entry.label);
    setFormUsername(entry.username);
    setFormPassword(entry.password);
    setFormUrl(entry.url);
    setFormNotes(entry.notes);
    setShowFormPassword(false);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cryptoKey) return;
    setFormError(null);

    const cleanLabel = formLabel.trim();
    if (!cleanLabel) {
      setFormError('Service or entry name is required.');
      return;
    }
    if (!formPassword) {
      setFormError('Password cannot be empty.');
      return;
    }

    const now = Date.now();
    const nextEntries: PasswordEntry[] = editingId
      ? entries.map((item) =>
          item.id === editingId
            ? {
                ...item,
                label: cleanLabel,
                username: formUsername.trim(),
                password: formPassword,
                url: formUrl.trim(),
                notes: formNotes.trim(),
                updatedAt: now,
              }
            : item
        )
      : [
          {
            id: `pw-${now}-${Math.random().toString(36).slice(2, 7)}`,
            label: cleanLabel,
            username: formUsername.trim(),
            password: formPassword,
            url: formUrl.trim(),
            notes: formNotes.trim(),
            createdAt: now,
            updatedAt: now,
          },
          ...entries,
        ];

    await saveEncryptedVault(nextEntries, cryptoKey);
    setEntries(nextEntries);
    setIsFormOpen(false);
  };

  const handleDeleteEntry = async (id: string) => {
    if (!cryptoKey) return;
    const nextEntries = entries.filter((e) => e.id !== id);
    await saveEncryptedVault(nextEntries, cryptoKey);
    setEntries(nextEntries);
    setConfirmDeleteId(null);
  };

  const handleCopy = async (value: string, keyId: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(keyId);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === keyId ? null : curr));
      }, 1500);
    } catch {
      // Clipboard blocked
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleRekeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRekeyError(null);
    setRekeySuccess(null);
    if (rekeyNext.length < 8) {
      setRekeyError('New master password must be at least 8 characters.');
      return;
    }
    if (rekeyNext !== rekeyConfirm) {
      setRekeyError('New passwords do not match.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await rekeyVaultMasterPassword(rekeyCurrent, rekeyNext);
      setCryptoKey(res.key);
      setEntries(res.entries);
      setRekeyCurrent('');
      setRekeyNext('');
      setRekeyConfirm('');
      setRekeySuccess('Master password updated and vault re-encrypted.');
    } catch {
      setRekeyError('Current master password is incorrect.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!cryptoSupported) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-[#FCFCFA] p-6 text-center dark:bg-[#09090B]">
        <Lock className="mb-3 h-8 w-8 text-zinc-400" />
        <h1 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Browser Encryption Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
          Your current browser context does not expose the Web Crypto API required to encrypt passwords securely.
        </p>
        <button
          type="button"
          onClick={onBackToEditor}
          className="mt-6 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Back to Editor
        </button>
      </main>
    );
  }

  // LOCKED OR FIRST-TIME SETUP VIEW
  if (!cryptoKey) {
    return (
      <main className="flex flex-1 flex-col overflow-y-auto bg-[#FCFCFA] px-4 py-10 dark:bg-[#09090B] sm:px-6">
        <div className="mx-auto w-full max-w-md">
          <button
            type="button"
            onClick={onBackToEditor}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Poetry Editor
          </button>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-[#111114] sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-serif text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {vaultExists ? 'Unlock Password Vault' : 'Create Password Vault'}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {vaultExists
                    ? 'Enter your master password to decrypt your saved credentials.'
                    : 'Protect your saved passwords with a master password.'}
                </p>
              </div>
            </div>

            {!vaultExists ? (
              <form onSubmit={handleCreateVault} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Master Password
                  </label>
                  <div className="relative">
                    <input
                      type={showMaster ? 'text' : 'password'}
                      value={masterInput}
                      onChange={(e) => setMasterInput(e.target.value)}
                      placeholder="At least 8 characters"
                      autoFocus
                      className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMaster((v) => !v)}
                      aria-label={showMaster ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showMaster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {masterInput && (
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <div className="flex flex-1 gap-1 pr-3">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1 flex-1 rounded-full ${
                              setupStrength.score >= step
                                ? setupStrength.score >= 3
                                  ? 'bg-emerald-600 dark:bg-emerald-500'
                                  : setupStrength.score === 2
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                : 'bg-zinc-200 dark:bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-medium text-zinc-500 dark:text-zinc-400">
                        {setupStrength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confirm Master Password
                  </label>
                  <input
                    type={showMaster ? 'text' : 'password'}
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Re-enter master password"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
                  />
                </div>

                {authError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {isProcessing ? 'Encrypting Vault...' : 'Create & Unlock Vault'}
                </button>

                <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Credentials are encrypted locally in your browser before storage. Remember your master password—it cannot be recovered if forgotten.
                </p>
              </form>
            ) : (
              <form onSubmit={handleUnlockVault} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Master Password
                  </label>
                  <div className="relative">
                    <input
                      type={showMaster ? 'text' : 'password'}
                      value={masterInput}
                      onChange={(e) => setMasterInput(e.target.value)}
                      placeholder="Enter master password"
                      autoFocus
                      className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMaster((v) => !v)}
                      aria-label={showMaster ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showMaster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <Unlock className="h-4 w-4" />
                  {isProcessing ? 'Decrypting...' : 'Unlock Vault'}
                </button>

                <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  {!confirmResetStep ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(true)}
                      className="text-xs text-zinc-500 transition-colors hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
                    >
                      Forgot master password? Reset vault
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/60 dark:bg-rose-950/30">
                      <p className="text-xs text-rose-700 dark:text-rose-300">
                        Resetting permanently erases all stored passwords in this vault.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetVault}
                          className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          Erase &amp; Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetStep(false)}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    );
  }

  // UNLOCKED VAULT WORKSPACE
  return (
    <main className="flex flex-1 flex-col overflow-y-auto bg-[#FCFCFA] px-4 py-8 dark:bg-[#09090B] sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
          <div>
            <button
              type="button"
              onClick={onBackToEditor}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Poetry Editor
            </button>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Password Vault
            </h1>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'} · Encrypted locally with AES-256-GCM · Auto-locks after 5m inactivity
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowRekeyPanel((v) => !v);
                setRekeyError(null);
                setRekeySuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Master Password
            </button>

            <button
              type="button"
              onClick={lockVault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock Vault
            </button>

            <button
              type="button"
              onClick={openNewEntryForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Password
            </button>
          </div>
        </div>

        {/* Change Master Password Panel */}
        {showRekeyPanel && (
          <form
            onSubmit={handleRekeySubmit}
            className="mt-5 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Change Master Password
              </h2>
              <button
                type="button"
                onClick={() => setShowRekeyPanel(false)}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="password"
                value={rekeyCurrent}
                onChange={(e) => setRekeyCurrent(e.target.value)}
                placeholder="Current master password"
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                type="password"
                value={rekeyNext}
                onChange={(e) => setRekeyNext(e.target.value)}
                placeholder="New master password (8+ chars)"
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                type="password"
                value={rekeyConfirm}
                onChange={(e) => setRekeyConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            {rekeyError && (
              <p className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {rekeyError}
              </p>
            )}
            {rekeySuccess && (
              <p className="mt-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {rekeySuccess}
              </p>
            )}
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={isProcessing}
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Update &amp; Re-encrypt
              </button>
            </div>
          </form>
        )}

        {/* Add / Edit Entry Form */}
        {isFormOpen && (
          <form
            onSubmit={handleSaveEntry}
            className="mt-5 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {editingId ? 'Edit Password Entry' : 'New Password Entry'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Service / Label
                </label>
                <input
                  type="text"
                  value={formLabel}
                  onChange={(e) => setFormLabel(e.target.value)}
                  placeholder="e.g. Submittable, Email, Cloud Backup"
                  autoFocus
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Username or Email
                </label>
                <input
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="writer@example.com"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFormPassword(generateStrongPassword(18));
                      setShowFormPassword(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Generate strong
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Enter or generate password"
                    className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-3 pr-9 font-mono text-xs text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPassword((v) => !v)}
                    aria-label={showFormPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    {showFormPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                {formPassword && (
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Strength: {formStrength.label}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Website URL (optional)
                </label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Recovery hint, account tier, or submission portal notes"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {editingId ? 'Save Changes' : 'Save Encrypted Entry'}
              </button>
            </div>
          </form>
        )}

        {/* Search Filter */}
        <div className="mt-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved passwords by service, username, or notes..."
              className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-9 pr-4 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100 dark:focus:border-blue-500"
            />
          </div>
        </div>

        {/* Entries List */}
        <div className="mt-5 space-y-2.5">
          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-[#111114]">
              <KeyRound className="mx-auto mb-2.5 h-6 w-6 text-zinc-400 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {searchQuery ? 'No matching entries' : 'Your password vault is empty'}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {searchQuery
                  ? 'Try a different search term.'
                  : 'Add your first credential to encrypt and store it safely.'}
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isRevealed = revealedIds.has(entry.id);
              const safeUrl = sanitizeSafeHttpUrl(entry.url);

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 transition-colors dark:border-zinc-800 dark:bg-[#111114]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {entry.label}
                        </h3>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={safeUrl}
                            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        {entry.username && (
                          <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                            <span className="font-mono">{entry.username}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(entry.username, `user-${entry.id}`)}
                              title="Copy username"
                              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                            >
                              {copiedKey === `user-${entry.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
                          <span className="font-mono text-xs">
                            {isRevealed ? entry.password : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleReveal(entry.id)}
                            title={isRevealed ? 'Hide password' : 'Reveal password'}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(entry.password, `pw-${entry.id}`)}
                            title="Copy password"
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          >
                            {copiedKey === `pw-${entry.id}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {entry.notes && (
                        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                          {entry.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditEntryForm(entry)}
                        title="Edit entry"
                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      {confirmDeleteId === entry.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="rounded bg-rose-600 px-2 py-1 text-xs font-medium text-white hover:bg-rose-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-2 py-1 text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          title="Delete entry"
                          className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
};
