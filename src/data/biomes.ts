export type BiomeId = 'forest' | 'snow' | 'desert' | 'urban' | 'space';

export interface BiomePalette {
  id: BiomeId;
  nameEn: string;
  nameFa: string;
  pathBase: string;
  pathSpeck: string;
  trenchEdge: string;
  highGround: string;
  highGroundSpeck: string;
  rock: string;
  rockHi: string;
  water: string;
  waterRipple: string;
  tree: string;
  bush: string;
  diggable: string;
  particleColor: string;
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  forest: {
    id: 'forest', nameEn: 'Forest', nameFa: 'جنگلی',
    pathBase: '#7c5c3e', pathSpeck: '#684c32', trenchEdge: '#4a331f',
    highGround: '#4c7a38', highGroundSpeck: '#3d662c',
    rock: '#6b7280', rockHi: '#9ca3af',
    water: '#1d6f8a', waterRipple: '#4fb3d4',
    tree: '#245224', bush: '#2d6a2d', diggable: '#5c4028',
    particleColor: 'rgba(220,210,170,0.35)'
  },
  snow: {
    id: 'snow', nameEn: 'Snow', nameFa: 'برفی',
    pathBase: '#94a3b8', pathSpeck: '#7f90a6', trenchEdge: '#475569',
    highGround: '#dbeafe', highGroundSpeck: '#bfdbfe',
    rock: '#64748b', rockHi: '#cbd5e1',
    water: '#0c4a6e', waterRipple: '#7dd3fc',
    tree: '#1e3a5f', bush: '#38bdf8', diggable: '#cbd5e1',
    particleColor: 'rgba(255,255,255,0.75)'
  },
  desert: {
    id: 'desert', nameEn: 'Desert', nameFa: 'بیابانی',
    pathBase: '#c29252', pathSpeck: '#a87b40', trenchEdge: '#785022',
    highGround: '#e6c27a', highGroundSpeck: '#d4ab60',
    rock: '#a84a2a', rockHi: '#d96b43',
    water: '#1f1d1a', waterRipple: '#453e35',
    tree: '#4d7c2e', bush: '#8c7a3c', diggable: '#b58443',
    particleColor: 'rgba(240,200,130,0.45)'
  },
  urban: {
    id: 'urban', nameEn: 'Urban', nameFa: 'شهری',
    pathBase: '#4b5563', pathSpeck: '#374151', trenchEdge: '#1f2937',
    highGround: '#9ca3af', highGroundSpeck: '#6b7280',
    rock: '#7c2d12', rockHi: '#b45309',
    water: '#1e3a3a', waterRipple: '#3b6b6b',
    tree: '#52525b', bush: '#3f6212', diggable: '#6b4c3b',
    particleColor: 'rgba(180,180,180,0.35)'
  },
  space: {
    id: 'space', nameEn: 'Space', nameFa: 'فضایی',
    pathBase: '#334155', pathSpeck: '#1e293b', trenchEdge: '#0ea5e9',
    highGround: '#475569', highGroundSpeck: '#3b4759',
    rock: '#312e81', rockHi: '#6366f1',
    water: '#1e1b4b', waterRipple: '#38bdf8',
    tree: '#0f766e', bush: '#06b6d4', diggable: '#3730a3',
    particleColor: 'rgba(125,211,252,0.7)'
  }
};
