import { BiomeId } from '../data/biomes';
import { ModeId } from '../data/config';
import { Lang } from '../data/i18n';
import { MapId } from '../data/maps';

const KEY = 'itt_save_v1';

export interface SaveData {
  lang: Lang;
  muted: boolean;
  mode: ModeId;
  map: MapId;
  biome: BiomeId;
  wins: number;
}

const DEFAULT_SAVE: SaveData = {
  lang: 'fa',
  muted: false,
  mode: 'standard',
  map: 'serpentine',
  biome: 'forest',
  wins: 0
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    return { ...DEFAULT_SAVE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}
