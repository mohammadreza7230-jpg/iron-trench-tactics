export type MapId = 'serpentine' | 'trench_maze' | 'tactical_lanes' | 'excavation';

export interface MapDefinition {
  id: MapId;
  nameEn: string;
  nameFa: string;
  isExcavation?: boolean;
  rows: string[];
}

export const MAPS: Record<MapId, MapDefinition> = {
  serpentine: {
    id: 'serpentine',
    nameEn: 'Serpentine',
    nameFa: 'مارپیچ و جناحین',
    rows: [
      'YY,,,,##,,,YYYY,,,##,,,,,,,,YY',
      'Y,,~~~,,,##,,,,,,T........111,',
      'Y,,~~~,,,##,,,,,,,........111,',
      'Y,,~~~,,,,Y,,,,,#,.B......111,',
      'Y,,,,,,,###,,T,,,,...T,##,,,,Y',
      'Y,Y,,,,,###,,,,,,,...,,##,,Y,Y',
      'Y,,,,#,,,,T,,,,T,,...,,T,,,YY,',
      'Y,,YY,,,T............,,~~~,,YY',
      'Y,,Y,,,,#...B........,,~~~,,YY',
      'Y,,,,,,,#............,,~~~,,YY',
      'Y,,##,,,T...T,,,T,,,,##,,,,,YY',
      'Y,,##,,,,...,,~~~,,,,##,,,Y,,Y',
      'Y,,,,,,,,...,,~~~,,,,,,YY,,,,Y',
      'Y,,,,T,,,...T,#,,,,,,##,,,Y,,Y',
      ',222........,,,,,##,,,,YY,,,,Y',
      ',222.....B..,T,,,##,,,,,,,,,,Y',
      ',222........,,Y,,,,,###,,,,,YY',
      'YY,,,,T,,,##,,,YYYY,,,,,##,,YY'
    ]
  },
  trench_maze: {
    id: 'trench_maze',
    nameEn: 'Trench Maze',
    nameFa: 'هزارتوی سنگرها',
    rows: [
      'YY,,,,##,,,,,,,,,,,,,,,,,,,,YY',
      'Y.........................111,',
      'Y...B.....................111,',
      'Y.........................111,',
      'Y...,,###,,T,,###,,T,,###,...Y',
      'Y...,,###,,,,,###,,,,,###,...Y',
      'Y...T.......B.......T.....,...',
      'Y...........###...........,...',
      'Y...,,~~~,,,###,,,~~~,,...,...',
      'Y...,,~~~,,,###,,,~~~,,...,...',
      'Y...........###...........,...',
      'Y...T.......B.......T.....,...',
      'Y...,,###,,,,,###,,,,,###,...Y',
      'Y...,,###,,T,,###,,T,,###,...Y',
      ',222......................,...',
      ',222...........B..........,...',
      ',222......................,...',
      'YY,,,,T,,,##,,,YYYY,,,,,##,,YY'
    ]
  },
  tactical_lanes: {
    id: 'tactical_lanes',
    nameEn: 'Tactical Lanes',
    nameFa: 'مسیرهای تقریبی',
    rows: [
      'YY,,,,##,,,YYYY,,,##,,,,,,,,YY',
      'Y.........................111,',
      'Y....B........T...........111,',
      'Y.........................111,',
      'Y...,,###,,T,,,,,##,,T,,,,...Y',
      'Y...,,~~~,,,,,,,,##,,,,,,,...Y',
      'Y...,,~~~...B.......T.....,...',
      'Y..........,,###,,........,...',
      'Y...T......,,###,,....B...,...',
      'Y..........,,~~~,,........,...',
      'Y...,,##,,,..~~~......T...,...',
      'Y...,,##,,....B...........,...',
      'Y...,,,,,,T,,,,,###,,T,,,,...Y',
      'Y...,,~~~,,,,,,,###,,,,,,,...Y',
      ',222......................,...',
      ',222....B........T........,...',
      ',222......................,...',
      'YY,,,,T,,,##,,,YYYY,,,,,##,,YY'
    ]
  },
  excavation: {
    id: 'excavation',
    nameEn: 'Unknown ? (Dig)',
    nameFa: 'زمین ناشناخته «؟»',
    isExcavation: true,
    rows: [
      'YY,,,,,,,,,,,,,,,,,,,,,,,,,,YY',
      'Y,DDDDDDDDDDDDDDDDDD......111,',
      'Y,DDDDDDDDDDDDDDDDDD......111,',
      'Y,DDDDDDDDDDDDDDDDDD......111,',
      'Y,DDDDDDDDTDDDDDDDDD......,,,Y',
      'Y,DDDDDDDDDDDDDDDDDDDDDDDD,,,Y',
      'Y,DDDDDDDDDDDDTDDDDDDDDDDD,,,Y',
      'Y,DDDDDDDDDDDDDDDDDDDDDDDD,,,Y',
      'Y,DDDDDDTDDDDDDDDDDTDDDDDD,,,Y',
      'Y,DDDDDDDDDDDDDDDDDDDDDDDD,,,Y',
      'Y,DDDDDDDDDDTDDDDDDDDDDDDD,,,Y',
      'Y,DDDDDDDDDDDDDDDDDDDDDDDD,,,Y',
      'Y,DDDDDDDDDDDDDDDDTDDDDDDD,,,Y',
      'Y,,,......DDDDDDDDDDDDDDDD,,,Y',
      ',222......DDDDDDDDDDDDDDDD,,,Y',
      ',222......DDDDDDDDDDDDDDDD,,,Y',
      ',222......DDDDDDDDDDDDDDDD,,,Y',
      'YY,,,,,,,,,,,,,,,,,,,,,,,,,,YY'
    ]
  }
};
