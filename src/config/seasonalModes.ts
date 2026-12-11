// Backward-compatible adapter re-exporting from the unified Special Occasion System
import {
  BUILTIN_OCCASION_LIST,
  BUILTIN_OCCASION_THEMES,
  SpecialOccasionTheme,
} from './specialOccasions';

export type SeasonalModeId = string;
export type SeasonalModeDefinition = SpecialOccasionTheme;

export const SEASONAL_MODES = BUILTIN_OCCASION_THEMES;
export const SEASONAL_MODE_LIST = BUILTIN_OCCASION_LIST;

export function resolveActiveSeasonalMode(params: {
  seasonalMode?: string;
  activeOccasionId?: string;
  seasonalModeEnabled?: boolean;
  customThemesMap?: Record<string, SpecialOccasionTheme>;
}): SpecialOccasionTheme {
  if (params.seasonalModeEnabled === false) {
    return BUILTIN_OCCASION_THEMES.default;
  }
  const id = params.activeOccasionId || params.seasonalMode || 'default';
  if (params.customThemesMap && params.customThemesMap[id]) {
    return params.customThemesMap[id];
  }
  if (id in BUILTIN_OCCASION_THEMES) {
    return BUILTIN_OCCASION_THEMES[id as keyof typeof BUILTIN_OCCASION_THEMES];
  }
  return BUILTIN_OCCASION_THEMES.default;
}
