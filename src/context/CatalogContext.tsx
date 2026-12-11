import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { CatalogConfig, DEFAULT_CATALOG_CONFIG } from '../config/catalogConfig';
import { SpecialOccasionTheme } from '../config/specialOccasions';
import {
  DESTINATIONS,
  Destination,
  TOUR_PACKAGES,
  TourPackage,
} from '../data/sriLankaData';
import {
  DEFAULT_SITE_CONTENT,
  loadPublishedCatalog,
  SiteContentConfig,
} from '../services/firestoreService';

interface CatalogContextValue {
  catalog: CatalogConfig;
  setCatalog: (next: CatalogConfig) => void;
  packages: TourPackage[];
  destinations: Destination[];
  siteContent: SiteContentConfig;
  customThemesMap: Record<string, SpecialOccasionTheme>;
  previewTheme: SpecialOccasionTheme | null;
  setPreviewTheme: (theme: SpecialOccasionTheme | null) => void;
  catalogLoading: boolean;
  catalogSource: 'defaults' | 'firestore';
  refreshCatalog: () => Promise<void>;
  resetCatalog: () => void;
}

const CatalogContext = createContext<CatalogContextValue>({
  catalog: DEFAULT_CATALOG_CONFIG,
  setCatalog: () => {},
  packages: TOUR_PACKAGES,
  destinations: DESTINATIONS,
  siteContent: DEFAULT_SITE_CONTENT,
  customThemesMap: {},
  previewTheme: null,
  setPreviewTheme: () => {},
  catalogLoading: false,
  catalogSource: 'defaults',
  refreshCatalog: async () => {},
  resetCatalog: () => {},
});

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<CatalogConfig>(DEFAULT_CATALOG_CONFIG);
  const [packages, setPackages] = useState<TourPackage[]>(TOUR_PACKAGES);
  const [destinations, setDestinations] = useState<Destination[]>(DESTINATIONS);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(
    DEFAULT_SITE_CONTENT,
  );
  const [customThemesMap, setCustomThemesMap] = useState<
    Record<string, SpecialOccasionTheme>
  >({});
  const [previewTheme, setPreviewTheme] = useState<SpecialOccasionTheme | null>(
    null,
  );
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogSource, setCatalogSource] = useState<'defaults' | 'firestore'>(
    'defaults',
  );

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const loaded = await loadPublishedCatalog();
      setCatalog(loaded.config);
      setPackages(loaded.packages);
      setDestinations(loaded.destinations);
      setSiteContent(loaded.siteContent);
      setCustomThemesMap(loaded.customThemesMap);
      setCatalogSource(loaded.fromFirestore ? 'firestore' : 'defaults');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const resetCatalog = () => {
    setCatalog(DEFAULT_CATALOG_CONFIG);
    setPackages(TOUR_PACKAGES);
    setDestinations(DESTINATIONS);
    setSiteContent(DEFAULT_SITE_CONTENT);
    setCustomThemesMap({});
    setPreviewTheme(null);
    setCatalogSource('defaults');
  };

  return (
    <CatalogContext.Provider
      value={{
        catalog,
        setCatalog,
        packages,
        destinations,
        siteContent,
        customThemesMap,
        previewTheme,
        setPreviewTheme,
        catalogLoading,
        catalogSource,
        refreshCatalog,
        resetCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  return useContext(CatalogContext);
}
