import { ChangeEvent, useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  FileText,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminProfile, useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  CURRENCY_META,
  SupportedCurrency,
  useCurrency,
} from '../../context/CurrencyContext';
import {
  AdminOperationalSettings,
  DEFAULT_BRAND_LOGO,
  deleteMediaAsset,
  MediaAssetRecord,
  removeAdminTeamMember,
  sanitizeId,
  saveAdminOperationalSettings,
  saveAdminTeamMember,
  saveContentSiteConfig,
  saveMediaAsset,
  SiteContentConfig,
} from '../../services/firestoreService';
import { SafeImage } from '../SafeImage';

// ---------------------------------------------------------------------------
// Module: Image Storage & Media Registry
// ---------------------------------------------------------------------------
export function AdminMediaModule({
  mediaAssets,
  onReload,
  onStatus,
}: {
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { user, getIdToken } = useAuth();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MediaAssetRecord['category']>('Destination');
  const [altText, setAltText] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onStatus('Image must be smaller than 4 MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Unable to read selected file.'));
        reader.readAsDataURL(file);
      });

      const token = await getIdToken();
      if (!token) throw new Error('Missing admin session token.');

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      });

      const json = (await res.json()) as {
        url?: string;
        storagePath?: string;
        mimeType?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Upload failed.');
      }

      const cleanTitle = title.trim() || file.name.replace(/\.[^.]+$/, '');
      const assetId = sanitizeId(`media-${cleanTitle}-${Date.now()}`);
      await saveMediaAsset({
        id: assetId,
        title: cleanTitle,
        category,
        url: json.url,
        storagePath: json.storagePath || '',
        altText: altText.trim() || `${cleanTitle} Sri Lanka luxury travel photography`,
        mimeType: json.mimeType || file.type || 'image/jpeg',
        sizeBytes: json.sizeBytes || file.size,
        uploadedBy: user?.uid || 'admin',
      });

      setTitle('');
      setAltText('');
      await onReload();
      onStatus(`Uploaded & registered "${cleanTitle}" cleanly.`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRegisterUrl = async () => {
    if (!manualUrl.trim() || !title.trim()) return;
    setUploading(true);
    try {
      const assetId = sanitizeId(`media-${title}-${Date.now()}`);
      await saveMediaAsset({
        id: assetId,
        title: title.trim(),
        category,
        url: manualUrl.trim(),
        storagePath: 'external-reference',
        altText: altText.trim() || title.trim(),
        mimeType: 'image/jpeg',
        sizeBytes: 0,
        uploadedBy: user?.uid || 'admin',
      });
      setTitle('');
      setAltText('');
      setManualUrl('');
      await onReload();
      onStatus('Media URL registered in asset library.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      onStatus(`Path: ${url}`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-medium text-white">
          Media & Image Storage
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Upload photography safely to server storage and register asset references without
          bloating database documents.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-300">Asset Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nine Arch Morning Mist"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Category</label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as MediaAssetRecord['category'])
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            >
              <option value="Destination">Destination</option>
              <option value="Tour">Tour</option>
              <option value="Activity">Activity</option>
              <option value="Fleet">Fleet</option>
              <option value="Hero">Hero</option>
              <option value="Occasion">Occasion / Celebration</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Alt Text</label>
            <input
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Descriptive accessibility caption"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5">
          <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{uploading ? 'Uploading...' : 'Upload JPEG / PNG / WebP'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>

          <div className="flex flex-1 min-w-[240px] items-center gap-2">
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Or register HTTPS image URL..."
              className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
            />
            <button
              type="button"
              disabled={uploading || !manualUrl.trim() || !title.trim()}
              onClick={() => void handleRegisterUrl()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Register URL</span>
            </button>
          </div>
        </div>
      </div>

      {mediaAssets.length === 0 ? (
        <div className="glass-surface rounded-2xl p-10 text-center text-sm text-slate-400">
          <ImageIcon className="mx-auto h-7 w-7 text-blue-300/60" aria-hidden="true" />
          <p className="mt-3">
            No custom uploaded media assets yet. Built-in Sri Lankan photography remains available
            in all tour and destination selectors.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mediaAssets.map((asset) => (
            <article
              key={asset.id}
              className="glass-panel flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#06122B]">
                <SafeImage
                  src={asset.url}
                  alt={asset.altText}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-xs text-blue-200">{asset.category}</p>
                  <h4 className="mt-1 truncate text-sm font-medium text-white">
                    {asset.title}
                  </h4>
                  <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                    {asset.url}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleCopy(asset.id, asset.url)}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-200 hover:text-white cursor-pointer"
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied Path</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Path</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await deleteMediaAsset(asset.id);
                      await onReload();
                      onStatus('Deleted media reference.');
                    }}
                    className="text-xs text-red-300 hover:text-red-200 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Live Currencies (USD, LKR, EUR, GBP, AUD)
// ---------------------------------------------------------------------------
export function AdminCurrenciesModule({
  settings,
  onReload,
  onStatus,
}: {
  settings: AdminOperationalSettings;
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const {
    rates,
    rateSource,
    updatedAt,
    loadingRates,
    refreshRates,
    markupPercent,
    setMarkupPercent,
    formatMoney,
  } = useCurrency();

  const [sampleUsd, setSampleUsd] = useState<number>(1000);
  const [defaultCurrency, setDefaultCurrency] = useState<SupportedCurrency>(
    settings.defaultCurrency,
  );
  const [saving, setSaving] = useState(false);

  const handleSaveCurrencyPolicy = async () => {
    setSaving(true);
    try {
      await saveAdminOperationalSettings({
        ...settings,
        defaultCurrency,
        exchangeMarkupPercent: markupPercent,
      });
      await onReload();
      onStatus('Saved default currency & exchange margin settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Live Currency Engine (LKR · USD · EUR · GBP)
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Powered by the server-cached exchange-rate proxy. Source: {rateSource}{' '}
            {updatedAt ? `· Updated ${new Date(updatedAt).toLocaleTimeString()}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshRates()}
          disabled={loadingRates}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingRates ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Live FX</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {(['LKR', 'EUR', 'GBP', 'AUD', 'USD'] as SupportedCurrency[]).map((code) => {
          const base = rates[code] ?? 1;
          const adjusted = code === 'USD' ? 1 : base * (1 + markupPercent / 100);
          return (
            <div key={code} className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">
                1 USD → {CURRENCY_META[code].label}
              </p>
              <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-white">
                {code === 'USD' ? '1.0000' : adjusted.toFixed(code === 'LKR' ? 2 : 4)}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-blue-200">
                ${sampleUsd.toLocaleString()} = {formatMoney(sampleUsd, code)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <Coins className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <h3 className="font-display text-2xl font-medium text-white">
            Conversion Policy & Sample Calculator
          </h3>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Test Quote Amount (USD)
            </label>
            <input
              type="number"
              min={1}
              value={sampleUsd}
              onChange={(e) => setSampleUsd(Math.max(1, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              FX Conversion Spread / Buffer (%)
            </label>
            <input
              type="number"
              min={0}
              max={15}
              step={0.25}
              value={markupPercent}
              onChange={(e) =>
                setMarkupPercent(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Default Dossier Currency
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as SupportedCurrency)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            >
              <option value="USD">USD ($)</option>
              <option value="LKR">LKR (Sri Lankan Rupee)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="AUD">AUD (A$)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveCurrencyPolicy()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Currency Settings'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Website Brand Logo & Editorial Content Editor
// ---------------------------------------------------------------------------
export function AdminContentModule({
  mediaAssets = [],
  onReload,
  onStatus,
}: {
  mediaAssets?: MediaAssetRecord[];
  onReload?: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { user, getIdToken } = useAuth();
  const { siteContent, refreshCatalog } = useCatalog();
  const [draft, setDraft] = useState<SiteContentConfig>(siteContent);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const persistContent = async (next: SiteContentConfig, successMsg: string) => {
    setSaving(true);
    try {
      await saveContentSiteConfig(next);
      await refreshCatalog();
      if (onReload) await onReload();
      onStatus(successMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    await persistContent(
      draft,
      'Published updated website logo, homepage copy, and concierge studio details.',
    );
  };

  const handleLogoFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onStatus('Logo image must be smaller than 4 MB.');
      e.target.value = '';
      return;
    }

    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Unable to read logo file.'));
        reader.readAsDataURL(file);
      });

      const token = await getIdToken();
      if (!token) throw new Error('Missing admin session token.');

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      });

      const json = (await res.json()) as {
        url?: string;
        storagePath?: string;
        mimeType?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Logo upload failed.');
      }

      await saveMediaAsset({
        id: sanitizeId(`logo-${Date.now()}`),
        title: `Website Logo (${file.name.replace(/\.[^.]+$/, '')})`,
        category: 'Hero',
        url: json.url,
        storagePath: json.storagePath || '',
        altText: 'Ceylon Horizon brand logo',
        mimeType: json.mimeType || file.type || 'image/png',
        sizeBytes: json.sizeBytes || file.size,
        uploadedBy: user?.uid || 'admin',
      });

      const updated = { ...draft, brandLogoUrl: json.url };
      setDraft(updated);
      await persistContent(
        updated,
        'Uploaded and published the new website logo.',
      );
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const activeLogoPreview = draft.brandLogoUrl || DEFAULT_BRAND_LOGO;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Brand Logo & Website Content
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Change the active Ceylon Horizon website logo, Hero headlines, and concierge studio
            details live.
          </p>
        </div>

        <button
          type="button"
          disabled={saving || uploadingLogo}
          onClick={() => void handleSave()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Publishing...' : 'Publish Logo & Copy'}</span>
        </button>
      </div>

      {/* Brand Logo Manager */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-blue-300" aria-hidden="true" />
            <h3 className="font-display text-2xl font-medium text-white">
              Website Brand Logo
            </h3>
          </div>
          {draft.brandLogoUrl !== DEFAULT_BRAND_LOGO && (
            <button
              type="button"
              disabled={saving || uploadingLogo}
              onClick={() => {
                const updated = { ...draft, brandLogoUrl: DEFAULT_BRAND_LOGO };
                setDraft(updated);
                void persistContent(
                  updated,
                  'Restored the default Ceylon Horizon brand logo.',
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
              <span>Restore Default Logo</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Live Logo Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#040B1A]/75 p-5 lg:col-span-4">
            <img
              src={activeLogoPreview}
              alt="Active Ceylon Horizon brand logo preview"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_BRAND_LOGO;
              }}
              className="h-24 w-24 rounded-2xl border border-blue-400/35 object-cover shadow-[0_10px_30px_rgba(37,99,235,0.3)]"
            />
            <p className="mt-3 text-xs font-medium text-white">
              Navbar, Footer & Admin Preview
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Square 1:1 PNG, JPEG, or WebP works best
            </p>
          </div>

          {/* Upload / URL / Library Selection */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {uploadingLogo
                    ? 'Uploading Logo...'
                    : 'Upload New Logo Image'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFileUpload}
                  disabled={uploadingLogo || saving}
                  className="sr-only"
                />
              </label>

              <span className="text-xs text-slate-400">
                Updates live across Navbar, Footer, Admin Desk & Browser Tab
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Or Paste Logo Image URL / Path
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={draft.brandLogoUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, brandLogoUrl: e.target.value })
                  }
                  placeholder="/uploads/... or https://..."
                  className="flex-1 min-w-[220px] rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 font-mono text-xs text-white focus:border-blue-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={saving || !draft.brandLogoUrl.trim()}
                  onClick={() =>
                    void persistContent(
                      draft,
                      'Saved custom logo URL across the website.',
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/20 px-4 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/35 disabled:opacity-50 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apply Logo</span>
                </button>
              </div>
            </div>

            {mediaAssets.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Or Pick from Uploaded Media Library
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {mediaAssets.slice(0, 8).map((asset) => {
                    const selected = draft.brandLogoUrl === asset.url;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          const updated = { ...draft, brandLogoUrl: asset.url };
                          setDraft(updated);
                          void persistContent(
                            updated,
                            `Set "${asset.title}" as the website logo.`,
                          );
                        }}
                        title={asset.title}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-400 bg-blue-600/25 text-white'
                            : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <img
                          src={asset.url}
                          alt={asset.altText}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 rounded-md object-cover shrink-0"
                        />
                        <span className="max-w-[120px] truncate">{asset.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <FileText className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <h3 className="font-display text-2xl font-medium text-white">
            Hero & Studio Copy
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300">Hero Eyebrow</label>
            <input
              type="text"
              value={draft.heroEyebrow}
              onChange={(e) => setDraft({ ...draft, heroEyebrow: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Hero Headline</label>
            <input
              type="text"
              value={draft.heroTitle}
              onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-300">Hero Subtitle</label>
            <textarea
              rows={2}
              value={draft.heroSubtitle}
              onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Concierge Email
            </label>
            <input
              type="email"
              value={draft.conciergeEmail}
              onChange={(e) => setDraft({ ...draft, conciergeEmail: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Concierge Phone
            </label>
            <input
              type="text"
              value={draft.conciergePhone}
              onChange={(e) => setDraft({ ...draft, conciergePhone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              WhatsApp Booking Number
            </label>
            <input
              type="text"
              value={draft.conciergeWhatsapp}
              onChange={(e) => setDraft({ ...draft, conciergeWhatsapp: e.target.value })}
              placeholder="+94 77 123 4567"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Studio Addresses
            </label>
            <input
              type="text"
              value={draft.officeAddress}
              onChange={(e) => setDraft({ ...draft, officeAddress: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Secure Admin Settings, RBAC Team & Notification Channels
// ---------------------------------------------------------------------------
export function AdminSettingsModule({
  settings,
  team,
  onReload,
  onStatus,
}: {
  settings: AdminOperationalSettings;
  team: AdminProfile[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { user, isSuperAdmin, getIdToken } = useAuth();
  const [draft, setDraft] = useState<AdminOperationalSettings>(settings);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'manager' | 'super_admin'>('manager');
  const [backendCheck, setBackendCheck] = useState<string>('Checking...');
  const [saving, setSaving] = useState(false);

  const verifyServerSession = async () => {
    const token = await getIdToken();
    if (!token) {
      setBackendCheck('Not signed in');
      return;
    }
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const json = (await res.json()) as { email?: string };
      setBackendCheck(`Verified by server (${json.email})`);
    } else {
      setBackendCheck(`Denied (${res.status})`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Security, Notifications & Admin Team
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Role-based Firestore authorization, backend ID-token enforcement, and Email /
            WhatsApp alert configuration.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void verifyServerSession()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-blue-400/35 bg-blue-600/20 px-4 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/35 cursor-pointer"
        >
          <ShieldCheck className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <span>Verify Backend Auth</span>
        </button>
      </div>

      {backendCheck !== 'Checking...' && (
        <div className="glass-surface rounded-xl px-4 py-3 text-xs text-blue-200">
          Backend Session Status: <span className="font-mono text-white">{backendCheck}</span>
        </div>
      )}

      {/* Email & WhatsApp Alert Settings */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <h3 className="font-display text-2xl font-medium text-white">
          Email & WhatsApp Dispatch Configuration
        </h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <label className="flex items-center justify-between text-sm font-medium text-white cursor-pointer">
              <span>Email Inquiry Alerts</span>
              <input
                type="checkbox"
                checked={draft.emailNotificationsEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, emailNotificationsEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-blue-600"
              />
            </label>
            <input
              type="email"
              value={draft.alertRecipientEmail}
              onChange={(e) => setDraft({ ...draft, alertRecipientEmail: e.target.value })}
              placeholder="concierge@ceylonhorizon.lk"
              className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <label className="flex items-center justify-between text-sm font-medium text-white cursor-pointer">
              <span>WhatsApp Concierge Alerts</span>
              <input
                type="checkbox"
                checked={draft.whatsappNotificationsEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, whatsappNotificationsEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-blue-600"
              />
            </label>
            <input
              type="text"
              value={draft.whatsappBusinessNumber}
              onChange={(e) =>
                setDraft({ ...draft, whatsappBusinessNumber: e.target.value })
              }
              placeholder="+94771234567"
              className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 font-mono text-xs text-white focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Default Concierge Auto-Reply Message
          </label>
          <textarea
            rows={2}
            value={draft.autoReplyTemplate}
            onChange={(e) => setDraft({ ...draft, autoReplyTemplate: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-xs text-white focus:border-blue-400 focus:outline-none"
          />
        </div>

        <div className="flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await saveAdminOperationalSettings(draft);
                await onReload();
                onStatus('Saved notification and operational settings.');
              } finally {
                setSaving(false);
              }
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Notification Settings</span>
          </button>
        </div>
      </div>

      {/* Admin RBAC Team Allowlist */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="border-b border-white/10 pb-3">
          <h3 className="font-display text-2xl font-medium text-white">
            Authorized Administrators (RBAC Allowlist)
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Only verified Google accounts listed as Active in Firestore /admins can access this
            dashboard or mutate pricing and bookings.
          </p>
        </div>

        <div className="space-y-2">
          {team.map((member) => (
            <div
              key={member.uid}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
            >
              <div>
                <p className="font-medium text-white">
                  {member.displayName}{' '}
                  <span className="font-mono text-slate-400">({member.email})</span>
                </p>
                <p className="mt-0.5 text-slate-400">
                  Role: {member.role} · Status: {member.status} · UID:{' '}
                  <span className="font-mono">{member.uid}</span>
                </p>
              </div>

              {isSuperAdmin && member.uid !== user?.uid && (
                <button
                  type="button"
                  onClick={async () => {
                    await removeAdminTeamMember(member.uid);
                    await onReload();
                    onStatus(`Revoked admin access for ${member.email}.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-400/25 bg-red-950/30 px-3 py-1.5 text-red-200 hover:bg-red-950/50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Revoke</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {isSuperAdmin && (
          <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-12">
            <input
              type="text"
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="Firebase User UID"
              className="rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 font-mono text-xs text-white sm:col-span-3"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Verified Google Email"
              className="rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-xs text-white sm:col-span-3"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Staff Name"
              className="rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-xs text-white sm:col-span-2"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as 'manager' | 'super_admin')}
              className="rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-xs text-white sm:col-span-2"
            >
              <option value="manager">Manager</option>
              <option value="super_admin">Super Admin</option>
            </select>
            <button
              type="button"
              disabled={!newUid.trim() || !newEmail.includes('@') || !newName.trim()}
              onClick={async () => {
                await saveAdminTeamMember({
                  uid: newUid.trim(),
                  email: newEmail.trim(),
                  displayName: newName.trim(),
                  role: newRole,
                  status: 'active',
                });
                setNewUid('');
                setNewEmail('');
                setNewName('');
                await onReload();
                onStatus('Added authorized administrator to Firestore allowlist.');
              }}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-40 sm:col-span-2 cursor-pointer"
            >
              Grant Access
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
