import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AnimationSpeed,
  BUILTIN_OCCASION_LIST,
  BUILTIN_OCCASION_THEMES,
  cloneOccasionThemeAsCustom,
  getTypographyFontFamily,
  OccasionCategory,
  OccasionDisplayMode,
  OccasionSceneKind,
  SCENE_KIND_OPTIONS,
  SpecialOccasionTheme,
  TypographyPreset,
} from '../../config/specialOccasions';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { HERO_IMAGE } from '../../data/sriLankaData';
import {
  activateOccasionOnSite,
  deleteOccasionThemeAdmin,
  fetchAllOccasionThemesAdmin,
  MediaAssetRecord,
  OccasionThemeStudioRecord,
  publishOccasionThemeById,
  restoreOriginalWebsiteDesign,
  sanitizeId,
  saveContentSiteConfig,
  saveMediaAsset,
  saveOccasionThemeStudio,
} from '../../services/firestoreService';

type StudioTab = 'library' | 'customizer';
type LibraryFilter =
  | 'All'
  | 'Sri Lankan Festival'
  | 'International Holiday'
  | 'Seasonal'
  | 'Custom Occasion';
type CustomizerPane =
  | 'identity'
  | 'colors'
  | 'media'
  | 'effects'
  | 'hospitality';

export function SpecialOccasionStudio({
  mediaAssets,
  onReload,
  onStatus,
  onPreviewLiveSite,
}: {
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
  onPreviewLiveSite: (theme: SpecialOccasionTheme, mode: OccasionDisplayMode) => void;
}) {
  const { user, getIdToken } = useAuth();
  const { siteContent, refreshCatalog } = useCatalog();

  const [studioTab, setStudioTab] = useState<StudioTab>('library');
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('All');
  const [customizerPane, setCustomizerPane] = useState<CustomizerPane>('identity');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [adminRecords, setAdminRecords] = useState<OccasionThemeStudioRecord[]>([]);
  const [loadingThemes, setLoadingThemes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'hero' | 'decor' | null>(null);

  const [displayMode, setDisplayMode] = useState<OccasionDisplayMode>(
    siteContent.occasionDisplayMode || 'full',
  );
  const activeId = siteContent.activeOccasionId || siteContent.seasonalMode || 'default';

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [newTemplateBaseId, setNewTemplateBaseId] = useState<string>('vesak');

  const refreshAdminThemes = async () => {
    setLoadingThemes(true);
    try {
      const stored = await fetchAllOccasionThemesAdmin();
      setAdminRecords(stored);
    } finally {
      setLoadingThemes(false);
    }
  };

  useEffect(() => {
    void refreshAdminThemes();
  }, []);

  useEffect(() => {
    setDisplayMode(siteContent.occasionDisplayMode || 'full');
  }, [siteContent.occasionDisplayMode]);

  // Merge built-in templates with Firestore draft/published studio records
  const mergedThemes = useMemo(() => {
    const byId = new Map<string, SpecialOccasionTheme>();
    for (const t of BUILTIN_OCCASION_LIST) {
      byId.set(t.id, t);
    }
    for (const rec of adminRecords) {
      byId.set(rec.id, {
        ...rec.draftTheme,
        isCustom: rec.isCustom,
        published: rec.published,
        hasUnpublishedChanges: rec.hasUnpublishedChanges,
      });
    }
    return Array.from(byId.values());
  }, [adminRecords]);

  const activeTheme = useMemo(
    () =>
      mergedThemes.find((t) => t.id === activeId) ?? BUILTIN_OCCASION_THEMES.default,
    [mergedThemes, activeId],
  );

  const [editingTheme, setEditingTheme] = useState<SpecialOccasionTheme>(
    () => activeTheme,
  );

  const openInCustomizer = (theme: SpecialOccasionTheme) => {
    setEditingTheme(JSON.parse(JSON.stringify(theme)) as SpecialOccasionTheme);
    setStudioTab('customizer');
  };

  const filteredLibrary = useMemo(() => {
    if (libraryFilter === 'All') return mergedThemes;
    if (libraryFilter === 'Custom Occasion') {
      return mergedThemes.filter((t) => t.isCustom);
    }
    return mergedThemes.filter((t) => t.category === libraryFilter);
  }, [mergedThemes, libraryFilter]);

  const handleActivateTheme = async (
    theme: SpecialOccasionTheme,
    mode: OccasionDisplayMode = displayMode,
  ) => {
    setSaving(true);
    try {
      if (theme.id !== 'default') {
        await saveOccasionThemeStudio(theme, { publishNow: true });
      }
      await activateOccasionOnSite({
        siteContent: {
          ...siteContent,
          seasonalBannerText: theme.defaultGreeting,
        },
        occasionId: theme.id,
        displayMode: mode,
      });
      await refreshAdminThemes();
      await refreshCatalog();
      await onReload();
      onStatus(
        theme.id === 'default'
          ? 'Restored Original Ceylon Horizon Website Design.'
          : `Activated "${theme.name}" (${mode === 'full' ? 'Full Celebration' : 'Subtle'} Mode).`,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreOriginal = async () => {
    setSaving(true);
    try {
      await restoreOriginalWebsiteDesign(siteContent);
      await refreshCatalog();
      await onReload();
      onStatus('Restored the Original Website Design. All seasonal effects and overlays deactivated.');
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchDisplayMode = async (nextMode: OccasionDisplayMode) => {
    setDisplayMode(nextMode);
    setSaving(true);
    try {
      await saveContentSiteConfig({
        ...siteContent,
        occasionDisplayMode: nextMode,
      });
      await refreshCatalog();
      onStatus(
        `Display mode set to ${
          nextMode === 'full' ? 'Full Celebration Experience' : 'Subtle Seasonal Accents'
        }.`,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const draftCopy: SpecialOccasionTheme = {
        ...editingTheme,
        hasUnpublishedChanges: true,
      };
      await saveOccasionThemeStudio(draftCopy, { publishNow: false });
      setEditingTheme(draftCopy);
      await refreshAdminThemes();
      onStatus(`Saved unpublished draft for "${draftCopy.name}". Visitors will not see it until published.`);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishChanges = async (alsoActivate: boolean) => {
    setSaving(true);
    try {
      const publishedTheme: SpecialOccasionTheme = {
        ...editingTheme,
        published: true,
        hasUnpublishedChanges: false,
      };
      await saveOccasionThemeStudio(publishedTheme, { publishNow: true });
      await publishOccasionThemeById(publishedTheme.id);
      if (alsoActivate || activeId === publishedTheme.id) {
        await activateOccasionOnSite({
          siteContent: {
            ...siteContent,
            seasonalBannerText: publishedTheme.defaultGreeting,
          },
          occasionId: publishedTheme.id,
          displayMode,
        });
      }
      setEditingTheme(publishedTheme);
      await refreshAdminThemes();
      await refreshCatalog();
      await onReload();
      onStatus(
        alsoActivate
          ? `Published & Activated "${publishedTheme.name}" live on the website.`
          : `Published changes to "${publishedTheme.name}".`,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateTheme = async (source: SpecialOccasionTheme) => {
    const newId = sanitizeId(`custom-${source.id}-${Date.now()}`);
    const clone = cloneOccasionThemeAsCustom(source, newId, `${source.name} Edition`);
    setSaving(true);
    try {
      await saveOccasionThemeStudio(clone, { publishNow: false });
      await refreshAdminThemes();
      openInCustomizer(clone);
      onStatus(`Created custom copy "${clone.name}". Edit and publish whenever ready.`);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustomTheme = async () => {
    const cleanName = newThemeName.trim();
    if (!cleanName) return;
    const base =
      mergedThemes.find((t) => t.id === newTemplateBaseId) ??
      BUILTIN_OCCASION_THEMES.default;
    const newId = sanitizeId(`custom-${cleanName}-${Date.now()}`);
    const created = cloneOccasionThemeAsCustom(base, newId, cleanName);
    setSaving(true);
    try {
      await saveOccasionThemeStudio(created, { publishNow: false });
      await refreshAdminThemes();
      setShowCreateModal(false);
      setNewThemeName('');
      openInCustomizer(created);
      onStatus(`Created custom theme "${created.name}". Customize visuals below or preview before publishing.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCustom = async (themeId: string) => {
    setSaving(true);
    try {
      if (activeId === themeId) {
        await restoreOriginalWebsiteDesign(siteContent);
      }
      await deleteOccasionThemeAdmin(themeId);
      setConfirmDeleteId(null);
      await refreshAdminThemes();
      await refreshCatalog();
      onStatus('Deleted custom occasion theme cleanly.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadThemeMedia = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'decor',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onStatus('Uploaded image must be smaller than 4 MB.');
      e.target.value = '';
      return;
    }

    setUploadingField(target);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Unable to read image file.'));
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
      if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed.');

      await saveMediaAsset({
        id: sanitizeId(`occasion-${target}-${Date.now()}`),
        title: `${editingTheme.shortLabel} ${target === 'hero' ? 'Background' : 'Decoration'}`,
        category: 'Occasion',
        url: json.url,
        storagePath: json.storagePath || '',
        altText: `${editingTheme.name} celebration artwork`,
        mimeType: json.mimeType || file.type || 'image/png',
        sizeBytes: json.sizeBytes || file.size,
        uploadedBy: user?.uid || 'admin',
      });

      setEditingTheme((prev) => ({
        ...prev,
        hasUnpublishedChanges: true,
        customHeroImageUrl: target === 'hero' ? json.url! : prev.customHeroImageUrl,
        customDecorationImageUrl:
          target === 'decor' ? json.url! : prev.customDecorationImageUrl,
        sceneKind:
          target === 'decor' && prev.sceneKind === 'none' ? 'custom_upload' : prev.sceneKind,
      }));
      await onReload();
      onStatus(
        `Uploaded custom ${
          target === 'hero' ? 'Hero background' : 'decoration overlay'
        } into Studio draft.`,
      );
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Command Header */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-blue-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Special Occasion Studio · Manual Admin Control</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-medium text-white">
              Seasonal & Cultural Celebration Studio
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Currently Live:{' '}
              <strong className="text-white">{activeTheme.name}</strong> (
              {activeId === 'default'
                ? 'Original Navy Design'
                : displayMode === 'full'
                  ? 'Full Celebration Mode'
                  : 'Subtle Celebration Mode'}
              ) · Themes never switch automatically without your manual approval.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Master Display Mode Toggle */}
            <div className="flex rounded-xl border border-white/15 bg-[#040B1A] p-1 text-xs">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSwitchDisplayMode('full')}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  displayMode === 'full'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Full Celebration Mode
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSwitchDisplayMode('subtle')}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  displayMode === 'subtle'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Subtle Mode
              </button>
            </div>

            <button
              type="button"
              disabled={saving || activeId === 'default'}
              onClick={() => void handleRestoreOriginal()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Original Website Design</span>
            </button>
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStudioTab('library')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                studioTab === 'library'
                  ? 'bg-blue-600 text-white'
                  : 'border border-white/15 bg-white/[0.04] text-slate-300 hover:text-white'
              }`}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Occasion Library ({mergedThemes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('customizer')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                studioTab === 'customizer'
                  ? 'bg-blue-600 text-white'
                  : 'border border-white/15 bg-white/[0.04] text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Studio Editor: {editingTheme.shortLabel}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/20 px-4 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Custom Theme</span>
          </button>
        </div>
      </div>

      {/* Create Custom Theme Modal */}
      {showCreateModal && (
        <div className="glass-panel rounded-3xl border border-emerald-400/35 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-2xl font-medium text-white">
              Create New Custom Occasion Theme
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Occasion / Campaign Name
              </label>
              <input
                type="text"
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                placeholder="e.g., Kandy Heritage Retreat Week or Colombo Yacht Gala"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Reusable Starting Template
              </label>
              <select
                value={newTemplateBaseId}
                onChange={(e) => setNewTemplateBaseId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                {mergedThemes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.category} · {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={!newThemeName.trim() || saving}
              onClick={() => void handleCreateCustomTheme()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create & Open in Studio</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: ALL 28+ THEMES LIBRARY                                         */}
      {/* ===================================================================== */}
      {studioTab === 'library' && (
        <div className="space-y-5">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'All',
                  'Sri Lankan Festival',
                  'International Holiday',
                  'Seasonal',
                  'Custom Occasion',
                ] as LibraryFilter[]
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryFilter(cat)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    libraryFilter === cat
                      ? 'border-blue-400 bg-blue-600/30 text-white'
                      : 'border-white/12 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {loadingThemes && (
              <span className="text-xs text-slate-400">Syncing custom themes...</span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredLibrary.map((theme) => {
              const isLive = activeId === theme.id;
              return (
                <div
                  key={theme.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                    isLive
                      ? 'border-emerald-400/60 bg-emerald-950/25 shadow-[0_12px_32px_rgba(16,185,129,0.2)]'
                      : 'border-white/12 bg-[#06122B]/70 hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {theme.palette.previewSwatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3.5 w-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {theme.occasionWindow}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span
                        className="text-[11px] font-medium uppercase tracking-wider"
                        style={{ color: theme.palette.textHighlightHex }}
                      >
                        {theme.category}
                      </span>
                      {theme.isCustom && (
                        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-200">
                          Custom
                        </span>
                      )}
                      {theme.hasUnpublishedChanges && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                          Draft Saved
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1 font-display text-xl font-medium text-white">
                      {theme.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300 line-clamp-2">
                      {theme.description}
                    </p>

                    <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
                      <p>
                        <span className="text-slate-400">Ritual: </span>
                        {theme.signatureRitual.title}
                      </p>
                      <p>
                        <span className="text-slate-400">Scene: </span>
                        {theme.sceneKind.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openInCustomizer(theme)}
                        className="flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        Customize
                      </button>
                      <button
                        type="button"
                        onClick={() => onPreviewLiveSite(theme, displayMode)}
                        title="Preview on live website before publishing"
                        className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-amber-200 hover:bg-white/10 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicateTheme(theme)}
                        title="Duplicate as custom theme"
                        className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-2 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {theme.isCustom && (
                        <button
                          type="button"
                          onClick={() =>
                            confirmDeleteId === theme.id
                              ? void handleDeleteCustom(theme.id)
                              : setConfirmDeleteId(theme.id)
                          }
                          title={
                            confirmDeleteId === theme.id
                              ? 'Click again to confirm deletion'
                              : 'Delete custom theme'
                          }
                          className={`inline-flex items-center rounded-xl border px-2.5 py-2 text-xs cursor-pointer ${
                            confirmDeleteId === theme.id
                              ? 'border-red-400 bg-red-600 text-white'
                              : 'border-red-400/25 bg-red-950/30 text-red-300 hover:bg-red-950/50'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        isLive
                          ? void handleRestoreOriginal()
                          : void handleActivateTheme(theme, displayMode)
                      }
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        isLive
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                          : 'bg-blue-600 text-white hover:bg-blue-500'
                      }`}
                    >
                      {isLive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>
                        {isLive
                          ? 'Active on Website (Click to Deactivate)'
                          : 'Activate Theme Manually'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: FULL THEME CUSTOMIZER & LIVE DESKTOP / MOBILE PREVIEW          */}
      {/* ===================================================================== */}
      {studioTab === 'customizer' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Studio Controls Column */}
          <div className="glass-panel rounded-3xl p-6 space-y-5 xl:col-span-7">
            {/* Sub-pane Selector */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
              {(
                [
                  { id: 'identity', label: 'Identity & Promo' },
                  { id: 'colors', label: 'Colors & Typography' },
                  { id: 'media', label: 'Images & Uploads' },
                  { id: 'effects', label: 'Effects & Mobile' },
                  { id: 'hospitality', label: 'Hospitality Copy' },
                ] as Array<{ id: CustomizerPane; label: string }>
              ).map((pane) => (
                <button
                  key={pane.id}
                  type="button"
                  onClick={() => setCustomizerPane(pane.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    customizerPane === pane.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-white/12 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {pane.label}
                </button>
              ))}
            </div>

            {/* PANE 1: Identity & Promo Offer + Countdown */}
            {customizerPane === 'identity' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Occasion Name
                    </label>
                    <input
                      type="text"
                      value={editingTheme.name}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          name: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Short Label
                    </label>
                    <input
                      type="text"
                      value={editingTheme.shortLabel}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          shortLabel: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Category
                    </label>
                    <select
                      value={editingTheme.category}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          category: e.target.value as OccasionCategory,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2 text-sm text-white"
                    >
                      <option value="Sri Lankan Festival">Sri Lankan Festival</option>
                      <option value="International Holiday">International Holiday</option>
                      <option value="Seasonal">Seasonal</option>
                      <option value="Custom Occasion">Custom Occasion</option>
                      <option value="Original">Original</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Occasion Window
                    </label>
                    <input
                      type="text"
                      value={editingTheme.occasionWindow}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          occasionWindow: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Hero Greeting Banner
                  </label>
                  <input
                    type="text"
                    value={editingTheme.defaultGreeting}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        defaultGreeting: e.target.value,
                        hasUnpublishedChanges: true,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Optional Hero Headline Override (leave blank to keep default website title)
                  </label>
                  <input
                    type="text"
                    value={editingTheme.heroHeadlineOverride}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        heroHeadlineOverride: e.target.value,
                        hasUnpublishedChanges: true,
                      })
                    }
                    placeholder="Optional seasonal headline..."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-sm text-white"
                  />
                </div>

                {/* Promotional Banner & Countdown */}
                <div className="rounded-2xl border border-white/12 bg-black/25 p-4 space-y-3">
                  <label className="flex items-center justify-between text-xs font-medium text-white cursor-pointer">
                    <span>Enable Promotional Offer Banner & Countdown</span>
                    <input
                      type="checkbox"
                      checked={editingTheme.promo.enabled}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          promo: { ...editingTheme.promo, enabled: e.target.checked },
                          effects: { ...editingTheme.effects, promoBannerEnabled: e.target.checked },
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editingTheme.promo.headline}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          promo: { ...editingTheme.promo, headline: e.target.value },
                          hasUnpublishedChanges: true,
                        })
                      }
                      placeholder="Promo headline"
                      className="rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={editingTheme.promo.offerCode}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          promo: { ...editingTheme.promo, offerCode: e.target.value },
                          hasUnpublishedChanges: true,
                        })
                      }
                      placeholder="Offer code (e.g., PERAHERA15)"
                      className="rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 font-mono text-xs text-white"
                    />
                    <input
                      type="text"
                      value={editingTheme.promo.ctaLabel}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          promo: { ...editingTheme.promo, ctaLabel: e.target.value },
                          hasUnpublishedChanges: true,
                        })
                      }
                      placeholder="Button label"
                      className="rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="datetime-local"
                      value={editingTheme.promo.countdownTargetIso.slice(0, 16)}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          promo: {
                            ...editingTheme.promo,
                            countdownTargetIso: e.target.value ? `${e.target.value}:00` : '',
                          },
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PANE 2: Colors, Animated Scene & Typography */}
            {customizerPane === 'colors' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Animated Celebration Scene
                    </label>
                    <select
                      value={editingTheme.sceneKind}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          sceneKind: e.target.value as OccasionSceneKind,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2 text-xs text-white"
                    >
                      {SCENE_KIND_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Headline Typography Style
                    </label>
                    <select
                      value={editingTheme.typography}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          typography: e.target.value as TypographyPreset,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2 text-xs text-white"
                    >
                      <option value="editorial_serif">Editorial Luxury Serif (Cormorant)</option>
                      <option value="heritage_royal">Royal Cultural Serif</option>
                      <option value="modern_sans">Crisp Contemporary Sans (Jakarta)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {(
                    [
                      { key: 'bgHex', label: 'Primary Canvas BG' },
                      { key: 'secondaryBgHex', label: 'Secondary Section BG' },
                      { key: 'accentHex', label: 'Primary Button Accent' },
                      { key: 'accentHoverHex', label: 'Button Hover Accent' },
                      { key: 'textHighlightHex', label: 'Highlight Gold / Text' },
                      { key: 'footerBgHex', label: 'Footer Background' },
                    ] as const
                  ).map((field) => (
                    <div
                      key={field.key}
                      className="rounded-xl border border-white/12 bg-black/25 p-3"
                    >
                      <label className="block text-[11px] font-medium text-slate-300">
                        {field.label}
                      </label>
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="color"
                          value={editingTheme.palette[field.key]}
                          onChange={(e) =>
                            setEditingTheme({
                              ...editingTheme,
                              palette: {
                                ...editingTheme.palette,
                                [field.key]: e.target.value,
                                previewSwatches:
                                  field.key === 'bgHex' ||
                                  field.key === 'accentHex' ||
                                  field.key === 'textHighlightHex'
                                    ? [
                                        field.key === 'bgHex'
                                          ? e.target.value
                                          : editingTheme.palette.bgHex,
                                        field.key === 'accentHex'
                                          ? e.target.value
                                          : editingTheme.palette.accentHex,
                                        field.key === 'textHighlightHex'
                                          ? e.target.value
                                          : editingTheme.palette.textHighlightHex,
                                      ]
                                    : editingTheme.palette.previewSwatches,
                              },
                              hasUnpublishedChanges: true,
                            })
                          }
                          className="h-8 w-10 cursor-pointer rounded border border-white/20 bg-transparent"
                        />
                        <span className="font-mono text-xs text-white">
                          {editingTheme.palette[field.key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PANE 3: Upload Custom Hero Backgrounds & Decorative Illustrations */}
            {customizerPane === 'media' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-white/12 bg-black/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-white">
                      Custom Celebration Hero Background Image
                    </p>
                    {editingTheme.customHeroImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTheme({
                            ...editingTheme,
                            customHeroImageUrl: '',
                            hasUnpublishedChanges: true,
                          })
                        }
                        className="text-[11px] text-red-300 hover:text-red-200 cursor-pointer"
                      >
                        Reset to Original Hero Photo
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploadingField === 'hero' ? 'Uploading...' : 'Upload Hero Backdrop'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleUploadThemeMedia(e, 'hero')}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      value={editingTheme.customHeroImageUrl}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          customHeroImageUrl: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      placeholder="Or paste background URL /uploads/..."
                      className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300">
                      Hero Scrim Darkness ({Math.round(editingTheme.customHeroOverlayOpacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.2}
                      max={0.9}
                      step={0.05}
                      value={editingTheme.customHeroOverlayOpacity}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          customHeroOverlayOpacity: Number(e.target.value),
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1 w-full accent-blue-600"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/12 bg-black/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-white">
                      Custom Corner Decoration / Sticker Image (PNG/WebP)
                    </p>
                    {editingTheme.customDecorationImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTheme({
                            ...editingTheme,
                            customDecorationImageUrl: '',
                            hasUnpublishedChanges: true,
                          })
                        }
                        className="text-[11px] text-red-300 hover:text-red-200 cursor-pointer"
                      >
                        Clear Custom Decoration
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white hover:bg-white/12 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploadingField === 'decor' ? 'Uploading...' : 'Upload Decoration Asset'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        onChange={(e) => void handleUploadThemeMedia(e, 'decor')}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      value={editingTheme.customDecorationImageUrl}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          customDecorationImageUrl: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      placeholder="Or paste transparent PNG decoration URL..."
                      className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>

                  {mediaAssets.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[11px] text-slate-400">
                        Quick-Pick from Media Storage (sets custom Hero backdrop):
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {mediaAssets.slice(0, 6).map((asset) => (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() =>
                              setEditingTheme({
                                ...editingTheme,
                                customHeroImageUrl: asset.url,
                                hasUnpublishedChanges: true,
                              })
                            }
                            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                          >
                            <img
                              src={asset.url}
                              alt=""
                              className="h-5 w-5 rounded object-cover"
                            />
                            <span className="max-w-[100px] truncate">{asset.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PANE 4: Animation Speed, Intensity, Sound, Desktop & Mobile Controls */}
            {customizerPane === 'effects' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Animation Speed
                    </label>
                    <select
                      value={editingTheme.effects.animationSpeed}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          effects: {
                            ...editingTheme.effects,
                            animationSpeed: e.target.value as AnimationSpeed,
                          },
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2 text-xs text-white"
                    >
                      <option value="slow">Serene & Slow</option>
                      <option value="normal">Balanced Luxury</option>
                      <option value="festive">Lively & Festive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Optional Holiday Music Theme
                    </label>
                    <select
                      value={editingTheme.effects.musicMood}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          effects: {
                            ...editingTheme.effects,
                            musicMood: e.target.value as SpecialOccasionTheme['effects']['musicMood'],
                            musicEnabled: e.target.value !== 'none',
                          },
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2 text-xs text-white"
                    >
                      <option value="none">No Background Music</option>
                      <option value="winter_bells">Winter Bells & Chimes</option>
                      <option value="festive_chimes">Celebration Gold Chimes</option>
                      <option value="lotus_calm">Calm Sanctuary Drone (Vesak / Poson)</option>
                      <option value="royal_drums">Ceremonial Festival Chimes</option>
                      <option value="romantic_strings">Gentle Warm Strings</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Particle & Decoration Intensity ({editingTheme.effects.intensityPercent}%)
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={editingTheme.effects.intensityPercent}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        effects: {
                          ...editingTheme.effects,
                          intensityPercent: Number(e.target.value),
                        },
                        hasUnpublishedChanges: true,
                      })
                    }
                    className="mt-1.5 w-full accent-blue-600"
                  />
                </div>

                {/* Individual Visual Effects Switches */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { key: 'particlesEnabled', label: 'Floating Particles / Snow / Fireworks' },
                      { key: 'cornerDecorationsEnabled', label: 'Festival Artwork & Corner Illustrations' },
                      { key: 'heroSceneEnabled', label: 'Hero Ambient Backdrop Accent' },
                      { key: 'spotlightSectionEnabled', label: 'Cultural Spotlight Storytelling' },
                      { key: 'loadingSplashEnabled', label: 'Themed Transition Splash' },
                      { key: 'musicEnabled', label: 'Allow Optional Visitor Audio' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={editingTheme.effects[item.key]}
                        onChange={(e) =>
                          setEditingTheme({
                            ...editingTheme,
                            effects: {
                              ...editingTheme.effects,
                              [item.key]: e.target.checked,
                            },
                            hasUnpublishedChanges: true,
                          })
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                    </label>
                  ))}
                </div>

                {/* Desktop & Mobile Appearance Controls */}
                <div className="border-t border-white/10 pt-3">
                  <p className="mb-2 text-xs font-medium text-white">
                    Desktop & Mobile Responsive Controls
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      [
                        { key: 'desktopParticles', label: 'Desktop: Animated Particles' },
                        { key: 'desktopDecorations', label: 'Desktop: Corner Artwork' },
                        { key: 'desktopPromoBanner', label: 'Desktop: Promo Banner' },
                        { key: 'mobileAnimationsEnabled', label: 'Mobile: Animated Particles' },
                        { key: 'mobileDecorationsEnabled', label: 'Mobile: Corner Artwork' },
                        { key: 'mobilePromoBanner', label: 'Mobile: Promo Banner' },
                      ] as const
                    ).map((resp) => (
                      <label
                        key={resp.key}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300 cursor-pointer"
                      >
                        <span>{resp.label}</span>
                        <input
                          type="checkbox"
                          checked={editingTheme.responsive[resp.key]}
                          onChange={(e) =>
                            setEditingTheme({
                              ...editingTheme,
                              responsive: {
                                ...editingTheme.responsive,
                                [resp.key]: e.target.checked,
                              },
                              hasUnpublishedChanges: true,
                            })
                          }
                          className="h-4 w-4 accent-blue-600"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PANE 5: Luxury Cultural Details & Keepsakes */}
            {customizerPane === 'hospitality' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Cultural Summary
                  </label>
                  <textarea
                    rows={2}
                    value={editingTheme.culturalSummary}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        culturalSummary: e.target.value,
                        hasUnpublishedChanges: true,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3.5 py-2 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Signature Ritual Title
                    </label>
                    <input
                      type="text"
                      value={editingTheme.signatureRitual.title}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          signatureRitual: {
                            ...editingTheme.signatureRitual,
                            title: e.target.value,
                          },
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Included Guest Keepsake
                    </label>
                    <input
                      type="text"
                      value={editingTheme.signatureKeepsake}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          signatureKeepsake: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Signature Cuisine
                    </label>
                    <input
                      type="text"
                      value={editingTheme.signatureCuisine}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          signatureCuisine: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Concierge Offer Note
                    </label>
                    <input
                      type="text"
                      value={editingTheme.offerNote}
                      onChange={(e) =>
                        setEditingTheme({
                          ...editingTheme,
                          offerNote: e.target.value,
                          hasUnpublishedChanges: true,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A] px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Save Draft / Preview / Publish Action Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewLiveSite(editingTheme, displayMode)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview Live Site</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handlePublishChanges(false)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/25 px-4 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish Edits</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handlePublishChanges(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish & Activate Now</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Interactive Preview Column */}
          <div className="glass-panel rounded-3xl p-5 space-y-4 xl:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <p className="text-xs font-medium text-white">
                Studio Live Preview ({displayMode === 'full' ? 'Full Mode' : 'Subtle Mode'})
              </p>
              <div className="flex rounded-lg border border-white/15 bg-[#040B1A] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 cursor-pointer ${
                    previewViewport === 'desktop'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  <Monitor className="h-3 w-3" aria-hidden="true" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 cursor-pointer ${
                    previewViewport === 'mobile'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  <Smartphone className="h-3 w-3" aria-hidden="true" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div className="flex justify-center">
              <div
                style={{
                  backgroundColor:
                    displayMode === 'full' ? editingTheme.palette.bgHex : '#040B1A',
                  borderColor: editingTheme.palette.panelBorder,
                }}
                className={`relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                  previewViewport === 'mobile' ? 'w-[300px]' : 'w-full'
                }`}
              >
                {/* Mini Hero Preview */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={editingTheme.customHeroImageUrl || HERO_IMAGE}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to top, ${
                        displayMode === 'full' ? editingTheme.palette.bgHex : '#040B1A'
                      } 5%, rgba(4,11,26,${editingTheme.customHeroOverlayOpacity || 0.58}) 70%)`,
                    }}
                  />
                  {editingTheme.customDecorationImageUrl && (
                    <img
                      src={editingTheme.customDecorationImageUrl}
                      alt=""
                      className="absolute top-3 right-3 h-14 w-14 rounded-lg object-contain opacity-85"
                    />
                  )}
                  <div className="relative z-10 flex h-full flex-col justify-end p-5">
                    <p
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: editingTheme.palette.textHighlightHex }}
                    >
                      {editingTheme.heroCtaBadge}
                    </p>
                    <h4
                      className="mt-1 text-xl font-medium text-white leading-tight"
                      style={{ fontFamily: getTypographyFontFamily(editingTheme.typography) }}
                    >
                      {editingTheme.heroHeadlineOverride || siteContent.heroTitle}
                    </h4>
                    <p className="mt-1 text-[11px] text-slate-200 line-clamp-2">
                      {editingTheme.defaultGreeting}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <span
                        className="rounded-lg px-3 py-1.5 text-[10px] font-medium text-white"
                        style={{ backgroundColor: editingTheme.palette.accentHex }}
                      >
                        Explore Destinations
                      </span>
                      <span className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-medium text-white">
                        Book Online
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mini Promo & Spotlight Strip */}
                <div className="p-4 space-y-3">
                  {editingTheme.promo.enabled && (
                    <div
                      className="rounded-xl border p-3 text-xs"
                      style={{
                        backgroundColor: editingTheme.palette.surfaceTint,
                        borderColor: editingTheme.palette.panelBorder,
                      }}
                    >
                      <p
                        className="text-[10px] font-semibold uppercase"
                        style={{ color: editingTheme.palette.textHighlightHex }}
                      >
                        {editingTheme.promo.badgeText}
                        {editingTheme.promo.offerCode ? ` · ${editingTheme.promo.offerCode}` : ''}
                      </p>
                      <p className="mt-0.5 font-medium text-white">
                        {editingTheme.promo.headline}
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-white/10 bg-black/25 p-3 text-[11px] text-slate-300 space-y-1">
                    <p className="font-semibold text-white">
                      Scene: {editingTheme.sceneKind.replace(/_/g, ' ')}
                    </p>
                    <p>
                      Speed: {editingTheme.effects.animationSpeed} · Intensity:{' '}
                      {editingTheme.effects.intensityPercent}%
                    </p>
                    <p>
                      Desktop Particles: {editingTheme.responsive.desktopParticles ? 'On' : 'Off'} ·
                      Mobile Animations: {editingTheme.responsive.mobileAnimationsEnabled ? 'On' : 'Off'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
