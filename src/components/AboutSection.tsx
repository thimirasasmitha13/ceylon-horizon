import {
  OccasionDisplayMode,
  resolveActiveOccasionTheme,
} from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';

const METRICS = [
  {
    value: '14 Years',
    label: 'Private Island Operations',
    detail: 'Colombo & Galle concierge studios operating year-round.',
  },
  {
    value: '28 Estates',
    label: 'Architectural Sanctuaries',
    detail: 'Vetted colonial villas, tea bungalows, and coastal camps.',
  },
  {
    value: '100%',
    label: 'Private Guided Access',
    detail: 'Dedicated chauffeurs, historians, and conservation trackers.',
  },
];

export function AboutSection({
  displayMode = 'full',
}: {
  displayMode?: OccasionDisplayMode;
}) {
  const { siteContent, customThemesMap, previewTheme } = useCatalog();
  const activeTheme = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
    previewTheme,
  });
  const isFull = activeTheme.id !== 'default' && displayMode === 'full';

  return (
    <section
      id="about"
      style={
        isFull
          ? {
              backgroundImage: `linear-gradient(to bottom, ${activeTheme.palette.bgHex}, ${activeTheme.palette.secondaryBgHex}, ${activeTheme.palette.bgHex})`,
              borderColor: activeTheme.palette.panelBorder,
            }
          : undefined
      }
      className="relative border-t border-white/10 bg-gradient-to-b from-[#040B1A] via-[#06132B] to-[#040B1A] py-24 sm:py-32 transition-colors duration-500"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p
              style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
              className="text-sm font-medium text-blue-300/90"
            >
              Our Craft
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.15rem)', textWrap: 'balance' }}
            >
              {siteContent.aboutTitle}
            </h2>
          </div>

          <div className="space-y-5 text-base leading-relaxed text-slate-300 lg:col-span-7">
            <p>
              Sri Lanka concentrates eight UNESCO heritage monuments, cloud-forest tea ridges,
              leopard reserves, and pelagic whale channels within an island compact enough to cross
              in an hour by air. The difference between an ordinary tour and an extraordinary
              journey lies in timing, solitude, and local stewardship.
            </p>
            <p>
              Ceylon Horizon pairs private aviation and custom-fitted vehicles with architectural
              estates and conservationists who know when the mist parts over Sigiriya, which reef is
              glass-calm in July, and where quiet hospitality endures.
            </p>
          </div>
        </div>

        {/* Clean 3-column tabular metric strip */}
        <div className="mt-16 grid grid-cols-1 gap-6 border-t border-white/10 pt-10 sm:grid-cols-3">
          {METRICS.map((item) => (
            <div key={item.label} className="glass-surface rounded-2xl p-6">
              <p className="font-display text-3xl font-medium tabular-nums text-white sm:text-4xl">
                {item.value}
              </p>
              <p
                style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
                className="mt-2 text-sm font-medium text-blue-200"
              >
                {item.label}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300/90">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
