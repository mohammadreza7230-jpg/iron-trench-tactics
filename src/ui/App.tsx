import React, { useEffect, useRef, useState } from 'react';
import { BIOMES, BiomeId } from '../data/biomes';
import { MODES, ModeId, TOWER_CONFIGS, TowerType, UNIT_SPECS } from '../data/config';
import { I18N, Lang } from '../data/i18n';
import { MAPS, MapId } from '../data/maps';
import { BOARD_H, BOARD_W, TILE_SIZE } from '../data/tiles';
import { SoundEngine } from '../audio/SoundEngine';
import { Simulation } from '../core/Simulation';
import { Camera, renderGame } from '../render/GameRenderer';
import { loadSave, persistSave } from '../platform/storage';

type ActionTool =
  | { kind: 'none' }
  | { kind: 'tower'; type: TowerType }
  | { kind: 'wall'; wetConcrete: boolean }
  | { kind: 'dig' };

export const App: React.FC = () => {
  const initial = loadSave();
  const [screen, setScreen] = useState<'menu' | 'play'>('menu');
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [muted, setMuted] = useState<boolean>(initial.muted);
  const [mode, setMode] = useState<ModeId>(initial.mode);
  const [mapId, setMapId] = useState<MapId>(initial.map);
  const [biomeId, setBiomeId] = useState<BiomeId>(initial.biome);
  const [tab, setTab] = useState<'towers' | 'combat' | 'eng'>('towers');
  const [tool, setTool] = useState<ActionTool>({ kind: 'none' });
  const [, setTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<SoundEngine>(new SoundEngine());
  const simRef = useRef<Simulation | null>(null);
  const camRef = useRef<Camera>({ x: BOARD_W / 2, y: BOARD_H / 2, zoom: 0.72 });
  const dragRef = useRef<{ down: boolean; moved: boolean; sx: number; sy: number; cx: number; cy: number }>({
    down: false, moved: false, sx: 0, sy: 0, cx: 0, cy: 0
  });

  const t = I18N[lang];
  const isRtl = lang === 'fa';

  useEffect(() => {
    soundRef.current.muted = muted;
    persistSave({ lang, muted, mode, map: mapId, biome: biomeId, wins: initial.wins });
  }, [lang, muted, mode, mapId, biomeId]);

  const startMatch = () => {
    soundRef.current.playUiClick();
    simRef.current = new Simulation(mapId, mode, biomeId, soundRef.current);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const fitZoom = Math.min(w / BOARD_W, (h - 94) / BOARD_H);
    camRef.current = { x: BOARD_W / 2, y: BOARD_H / 2, zoom: Math.max(fitZoom, 0.58) };
    setTool({ kind: 'none' });
    setScreen('play');
  };

  useEffect(() => {
    if (screen !== 'play') return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let uiTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      const sim = simRef.current;
      if (sim) {
        while (acc >= 1 / 60) {
          sim.step(1 / 60);
          acc -= 1 / 60;
        }
        const canvas = canvasRef.current;
        if (canvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = window.innerWidth;
          const h = window.innerHeight;
          if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderGame(ctx, sim, camRef.current, w, h, tool.kind === 'tower');
          }
        }
      }
      uiTimer += dt;
      if (uiTimer >= 0.12) {
        uiTimer = 0;
        setTick((n) => n + 1);
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [screen, tool]);

  const screenToWorld = (clientX: number, clientY: number) => {
    const cam = camRef.current;
    const wx = (clientX - window.innerWidth / 2) / cam.zoom + cam.x;
    const wy = (clientY - window.innerHeight / 2) / cam.zoom + cam.y;
    return { wx, wy, gx: Math.floor(wx / TILE_SIZE), gy: Math.floor(wy / TILE_SIZE) };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      down: true, moved: false,
      sx: e.clientX, sy: e.clientY,
      cx: camRef.current.x, cy: camRef.current.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d.down) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.hypot(dx, dy) > 8) {
      d.moved = true;
      camRef.current.x = Math.max(0, Math.min(BOARD_W, d.cx - dx / camRef.current.zoom));
      camRef.current.y = Math.max(0, Math.min(BOARD_H, d.cy - dy / camRef.current.zoom));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    d.down = false;
    if (d.moved) return; // Panning never triggers tap actions
    const sim = simRef.current;
    if (!sim) return;

    const { wx, wy, gx, gy } = screenToWorld(e.clientX, e.clientY);

    if (tool.kind === 'tower') {
      const res = sim.buildTower(tool.type, gx, gy);
      if (res === 'invalid_pad') sim.showToast(t.msgPadOnly);
      if (res === 'ok') setTool({ kind: 'none' });
      return;
    }
    if (tool.kind === 'wall') {
      const res = sim.orderEngineerWall(gx, gy, tool.wetConcrete);
      if (res === 'quoridor') sim.showToast(t.msgQuoridor);
      if (res === 'ok') setTool({ kind: 'none' });
      return;
    }
    if (tool.kind === 'dig') {
      sim.orderDig(gx, gy);
      return;
    }

    // Check tower tap
    const tappedTower = sim.towers.find((tw) => Math.hypot(tw.x - wx, tw.y - wy) < 28);
    if (tappedTower) {
      sim.selectedTowerId = tappedTower.id;
      sim.selectedHero = false;
      return;
    }
    sim.selectedTowerId = null;

    // Hero Select-to-Move
    const hero = sim.getHero();
    if (hero && Math.hypot(hero.x - wx, hero.y - wy) < 28) {
      sim.selectedHero = !sim.selectedHero;
      if (sim.selectedHero) sim.showToast(t.msgHeroSelected);
      return;
    }
    if (sim.selectedHero) {
      sim.commandHeroMove(gx, gy);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    camRef.current.zoom = Math.max(0.45, Math.min(1.6, camRef.current.zoom + delta));
  };

  const sim = simRef.current;
  const selectedTower = sim?.towers.find((tw) => tw.id === sim.selectedTowerId);
  const hero = sim?.getHero();

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div className="portrait-lock">
        <h2 style={{ margin: 0, color: '#fbbf24' }}>{t.rotateTitle}</h2>
        <p style={{ margin: 0, color: '#9ca3af' }}>{t.rotateDesc}</p>
      </div>

      {screen === 'menu' ? (
        <div style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px',
          background: 'radial-gradient(circle at 50% 35%, #2a1d17 0%, #11161f 75%)'
        }}>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 900, fontSize: 18, color: '#fbbf24', letterSpacing: 1 }}>{t.title}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>
              <button className="btn" onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}>
                {lang === 'fa' ? 'EN' : 'فارسی'}
              </button>
            </div>
          </div>

          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, minmax(180px, 1fr))', gap: 12,
            width: '100%', maxWidth: 820, background: 'rgba(18,24,33,0.85)',
            border: '2px solid #3f4c60', borderRadius: 10, padding: 14
          }}>
            <div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>{t.mode}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(Object.keys(MODES) as ModeId[]).map((m) => (
                  <button key={m} className={`btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
                    {lang === 'fa' ? MODES[m].nameFa : MODES[m].nameEn}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>{t.map}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(Object.keys(MAPS) as MapId[]).map((m) => (
                  <button key={m} className={`btn ${mapId === m ? 'active' : ''}`} onClick={() => setMapId(m)}>
                    {lang === 'fa' ? MAPS[m].nameFa : MAPS[m].nameEn}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>{t.biome}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(Object.keys(BIOMES) as BiomeId[]).map((b) => (
                  <button key={b} className={`btn ${biomeId === b ? 'active' : ''}`} onClick={() => setBiomeId(b)}>
                    {lang === 'fa' ? BIOMES[b].nameFa : BIOMES[b].nameEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button className="btn primary" style={{ padding: '10px 44px', fontSize: 15 }} onClick={startMatch}>
            {t.deploy}
          </button>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
          />

          {/* Compact Top HUD */}
          <div className="hud-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span>{t.wave} {sim?.wave ?? 1}/{MODES[mode].totalWaves}</span>
              <span style={{ color: '#fbbf24', fontWeight: 800 }}>{t.req}: {Math.floor(sim?.req ?? 0)}</span>
              <span style={{ color: '#4ade80' }}>{t.hq}: {Math.ceil(sim?.playerHqHp ?? 0)}</span>
              <span style={{ color: '#f87171' }}>{t.enemyHq}: {Math.ceil(sim?.enemyHqHp ?? 0)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button className="btn" onClick={() => setMuted(!muted)}>{muted ? '🔇' : '🔊'}</button>
              <button className="btn" onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}>
                {lang === 'fa' ? 'EN' : 'FA'}
              </button>
              <button className="btn danger" onClick={() => setScreen('menu')}>{t.exit}</button>
            </div>
          </div>

          {/* Toast */}
          {sim && sim.toastTimer > 0 && (
            <div style={{
              position: 'fixed', top: 46, left: '50%', transform: 'translateX(-50%)',
              background: 'rgba(15,23,42,0.92)', border: '1px solid #fbbf24',
              padding: '4px 12px', borderRadius: 6, fontSize: 12, zIndex: 30
            }}>
              {sim.toastMsg}
            </div>
          )}

          {/* Compact Floating Tower Card */}
          {sim && selectedTower && (
            <div style={{
              position: 'fixed', top: 48, right: 12, zIndex: 25,
              background: 'rgba(17,24,39,0.94)', border: '1px solid #38bdf8',
              borderRadius: 8, padding: 8, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 150
            }}>
              <div style={{ fontWeight: 800, fontSize: 12 }}>
                {lang === 'fa' ? TOWER_CONFIGS[selectedTower.type].nameFa : TOWER_CONFIGS[selectedTower.type].nameEn} (T{selectedTower.tier + 1})
              </div>
              <div style={{ fontSize: 11, color: '#fbbf24' }}>
                {t.ammo}: {selectedTower.ammo}/{selectedTower.maxAmmo}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {selectedTower.tier < 2 && (
                  <button className="btn primary" onClick={() => sim.upgradeTower(selectedTower.id)}>
                    {t.upgrade} ({TOWER_CONFIGS[selectedTower.type].tiers[selectedTower.tier + 1].cost})
                  </button>
                )}
                <button
                  className={`btn ${selectedTower.priorityAmmo ? 'active' : ''}`}
                  onClick={() => sim.toggleTowerPriority(selectedTower.id)}
                >
                  {selectedTower.priorityAmmo ? t.priorityOn : t.priority}
                </button>
              </div>
            </div>
          )}

          {/* Centered Tactical Promotion Popup */}
          {sim?.pendingPromotion && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 50,
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
            }}>
              <div style={{
                background: '#1e293b', border: '2px solid #fbbf24', borderRadius: 12,
                padding: 16, maxWidth: 680, width: '100%', textAlign: 'center'
              }}>
                <h3 style={{ margin: '0 0 12px', color: '#fbbf24' }}>{t.promotion}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  {sim.pendingPromotion.map((card) => (
                    <div key={card.id} style={{
                      background: '#0f172a', border: '1px solid #475569', borderRadius: 8,
                      padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8
                    }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{lang === 'fa' ? card.titleFa : card.titleEn}</div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>{lang === 'fa' ? card.descFa : card.descEn}</div>
                      <button className="btn primary" style={{ justifyContent: 'center' }} onClick={() => sim.pickPromotion(card.id)}>
                        {t.select}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Victory / Defeat Modal */}
          {sim && sim.status !== 'playing' && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', zIndex: 60,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <div style={{
                background: '#1e293b', border: '2px solid #fbbf24', borderRadius: 12,
                padding: 24, textAlign: 'center', minWidth: 260
              }}>
                <h2 style={{ margin: '0 0 14px', color: sim.status === 'victory' ? '#4ade80' : '#f87171' }}>
                  {sim.status === 'victory' ? t.victory : t.defeat}
                </h2>
                <button className="btn primary" onClick={startMatch}>{t.restart}</button>
              </div>
            </div>
          )}

          {/* Compact Tabbed Bottom HUD */}
          <div className="hud-bottom">
            <div style={{ display: 'flex', gap: 4 }}>
              <button className={`btn ${tab === 'towers' ? 'active' : ''}`} onClick={() => setTab('towers')}>{t.tabTowers}</button>
              <button className={`btn ${tab === 'combat' ? 'active' : ''}`} onClick={() => setTab('combat')}>{t.tabCombat}</button>
              <button className={`btn ${tab === 'eng' ? 'active' : ''}`} onClick={() => setTab('eng')}>{t.tabEng}</button>
            </div>

            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              {tab === 'towers' && (['mg', 'artillery', 'bunker'] as TowerType[]).map((tw) => (
                <button
                  key={tw}
                  className={`btn ${tool.kind === 'tower' && tool.type === tw ? 'active' : ''}`}
                  onClick={() => setTool({ kind: 'tower', type: tw })}
                >
                  {lang === 'fa' ? TOWER_CONFIGS[tw].nameFa : TOWER_CONFIGS[tw].nameEn} ({TOWER_CONFIGS[tw].tiers[0].cost})
                </button>
              ))}

              {tab === 'combat' && (
                <>
                  <button className="btn" onClick={() => sim?.enqueueUnit('rifleman')}>
                    {t.rifleman} ({UNIT_SPECS.rifleman.cost})
                  </button>
                  <button
                    className={`btn ${sim?.selectedHero ? 'active' : ''}`}
                    onClick={() => {
                      if (sim && hero) {
                        sim.selectedHero = true;
                        camRef.current.x = hero.x;
                        camRef.current.y = hero.y;
                      }
                    }}
                  >
                    {t.hero} {hero ? `HP ${Math.ceil(hero.hp)}` : `${Math.ceil(sim?.heroRespawnTimer ?? 0)}s`}
                  </button>
                </>
              )}

              {tab === 'eng' && (
                <>
                  <button className="btn" onClick={() => sim?.enqueueUnit('ammo_carrier')}>{t.carrier} (55)</button>
                  <button className={`btn ${tool.kind === 'wall' && !tool.wetConcrete ? 'active' : ''}`} onClick={() => { setTool({ kind: 'wall', wetConcrete: false }); sim?.showToast(t.msgSelectPath); }}>{t.forklift} (70)</button>
                  <button className={`btn ${tool.kind === 'wall' && tool.wetConcrete ? 'active' : ''}`} onClick={() => { setTool({ kind: 'wall', wetConcrete: true }); sim?.showToast(t.msgSelectPath); }}>{t.mixer} (95)</button>
                  <button className={`btn ${tool.kind === 'dig' ? 'active' : ''}`} onClick={() => { setTool({ kind: 'dig' }); sim?.showToast(t.msgSelectDig); }}>{t.digger} (65)</button>
                  <button className="btn" onClick={() => sim?.enqueueUnit('escort_t1')}>{t.escort1} (60)</button>
                  <button className="btn" onClick={() => sim?.enqueueUnit('escort_t2')}>{t.escort2} (90)</button>
                  <button className="btn" onClick={() => sim?.enqueueUnit('repair')}>{t.repair} (65)</button>
                  <button className="btn" onClick={() => sim?.enqueueUnit('radar')}>{t.radar} (75)</button>
                </>
              )}
            </div>

            <div style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>
              Q1:{sim?.q1.length ?? 0}/5 | Q2:{sim?.q2.length ?? 0}/5
            </div>
          </div>
        </>
      )}
    </div>
  );
};
