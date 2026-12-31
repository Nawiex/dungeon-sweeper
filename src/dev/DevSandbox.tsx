import { useState } from 'react';
import {
  ALL_BIOME_IDS,
  BOSS_CATALOG,
  CONSUMABLE_ITEM_IDS,
  JOB_LIST,
  MINIBOSS_CATALOG,
  MONSTER_CATALOG,
  getHeroPortraitPath,
  getHeroSpritePath,
  getMonsterSpritePath,
} from '../engine';
import type { BiomeId, BiomeTier } from '../engine';
import { GnomeMerchantSvg } from '../components/GnomeMerchantSvg';
import { ConsumableGlyph, GoldCoinIcon } from '../components/InventoryBar';
import { ColossalBossSvg, MiniBossSvg, isColossalBossVisual, isMiniBossVisual } from '../components/MonsterSprite';

export interface DevSandboxActions {
  applyPreset: (mode: 'shop' | 'shop-ghost' | 'levelup' | 'affixes' | 'miniboss' | 'boss', bossOverride?: string) => void;
  loadBiomePreset: (biomeId: BiomeId, tier: BiomeTier) => void;
  openShop: () => void;
  addGold: (amount: number) => void;
  grantLevelUp: () => void;
  nextFloor: () => void;
  giveKingAndGear: () => void;
  toggleGhostMode: () => void;
}

interface DevToolbarProps {
  actions: DevSandboxActions;
  onOpenSprites: () => void;
}

export function DevToolbar({ actions, onOpenSprites }: DevToolbarProps) {
  const [open, setOpen] = useState(false);
  const [biomeId, setBiomeId] = useState<BiomeId>('CATACOMBS');
  const [biomeTier, setBiomeTier] = useState<BiomeTier>(4);

  return (
    <div className="dev-toolbar-anchor" aria-label="DEV Sandbox">
      <button
        type="button"
        className={`dev-pill-btn ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
      >
        DEV
      </button>

      {open && (
        <div className="dev-popover" role="menu">
          <div className="dev-popover-head">
            <strong>Sandbox (Local Only)</strong>
            <button type="button" className="dev-close-x" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.openShop();
              setOpen(false);
            }}
          >
            Abrir Tienda
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.addGold(100);
            }}
          >
            +100 Oro
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.grantLevelUp();
              setOpen(false);
            }}
          >
            Subir Nivel (+XP)
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.nextFloor();
              setOpen(false);
            }}
          >
            Siguiente Piso
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.giveKingAndGear();
            }}
          >
            Dar Gema del Rey + Equipo Rúnico
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.toggleGhostMode();
            }}
          >
            Alternar Modo Fantasma
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.applyPreset('affixes');
              setOpen(false);
            }}
          >
            Sala de Affixes
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.applyPreset('miniboss');
              setOpen(false);
            }}
          >
            Sala Mini-Boss 2×2
          </button>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.applyPreset('boss');
              setOpen(false);
            }}
          >
            Arena Boss 3×3
          </button>
          <div className="dev-biome-row">
            <select
              className="dev-biome-select"
              value={biomeId}
              onChange={(e) => setBiomeId(e.target.value as BiomeId)}
              aria-label="DEV Biome"
            >
              {ALL_BIOME_IDS.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <select
              className="dev-biome-select"
              style={{ maxWidth: '52px' }}
              value={biomeTier}
              onChange={(e) => setBiomeTier(Number(e.target.value) as BiomeTier)}
              aria-label="DEV Biome Tier"
            >
              {[1, 2, 3, 4, 5, 6].map((tier) => (
                <option key={tier} value={tier}>
                  T{tier}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="dev-action-btn"
            onClick={() => {
              actions.loadBiomePreset(biomeId, biomeTier);
              setOpen(false);
            }}
          >
            Cargar Bioma
          </button>
          <button
            type="button"
            className="dev-action-btn is-sprites"
            onClick={() => {
              onOpenSprites();
              setOpen(false);
            }}
          >
            Galería Sprites
          </button>
          <div className="dev-perf-box" data-testid="dev-perf-box">
            {(() => {
              const p =
                typeof window !== 'undefined' && window.__DS_PERF__
                  ? window.__DS_PERF__
                  : {
                      tilesLayerRenders: 0,
                      tileRenders: 0,
                      bossLayerRenders: 0,
                      bossSvgRenders: 0,
                      wallLayerRenders: 0,
                    };
              return (
                <>
                  <span>
                    L:{p.tilesLayerRenders} T:{p.tileRenders} B:{p.bossLayerRenders} S:{p.bossSvgRenders} W:{p.wallLayerRenders}
                  </span>
                  <button
                    type="button"
                    className="dev-perf-reset-btn"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.__DS_PERF__ = {
                          tilesLayerRenders: 0,
                          tileRenders: 0,
                          bossLayerRenders: 0,
                          bossSvgRenders: 0,
                          wallLayerRenders: 0,
                        };
                      }
                      setOpen(false);
                      setTimeout(() => setOpen(true), 0);
                    }}
                  >
                    Reset
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export function DevSpriteGallery({ onClose }: { onClose: () => void }) {
  const bosses = Object.values(BOSS_CATALOG);
  const tiers = [1, 2, 3, 4, 5, 6, 7] as const;
  const biomeShort: Record<BiomeId, string> = {
    CATACOMBS: 'CAT',
    ENCHANTED_FOREST: 'FOR',
    SPORE_SWAMP: 'SWP',
    FROZEN_PEAK: 'ICE',
    VOLCANIC_ABYSS: 'VOL',
  };

  return (
    <div className="dev-sprite-gallery" role="region" aria-label="Dev Sprite Gallery">
      <div className="dev-gallery-head">
        <div>
          <h2>DEV Sprite Gallery</h2>
          <p>Héroes, {MONSTER_CATALOG.length} Monstruos (Tiers 1–7), Bosses e Ítems</p>
        </div>
        <button type="button" className="dev-gallery-back-btn" onClick={onClose}>
          Volver
        </button>
      </div>

      <section className="dev-gallery-section">
        <h3>Héroes &amp; Mercader</h3>
        <div className="dev-gallery-grid">
          {JOB_LIST.map((job) => (
            <div key={job.id} className="dev-gallery-card">
              <div className="dev-gallery-pair">
                <span className="dev-tile-bg">
                  <img src={getHeroSpritePath(job.id)} alt={job.name} width={44} height={44} />
                </span>
                <img src={getHeroPortraitPath(job.id)} alt={`${job.name} portrait`} width={44} height={44} />
              </div>
              <code>{job.id}</code>
            </div>
          ))}
          <div className="dev-gallery-card">
            <GnomeMerchantSvg size={54} />
            <code>gnome_merchant</code>
          </div>
          <div className="dev-gallery-card">
            <GoldCoinIcon size={36} />
            <code>gold_coin</code>
          </div>
        </div>
      </section>

      {tiers.map((tier) => {
        const list = MONSTER_CATALOG.filter((m) => m.tier === tier);
        return (
          <section key={tier} className="dev-gallery-section">
            <h3>Tier {tier} ({list.length})</h3>
            <div className="dev-gallery-grid">
              {list.map((m) => (
                <div key={m.id} className="dev-gallery-card">
                  <div className="dev-tile-bg">
                    <img
                      src={getMonsterSpritePath(m.visualId)}
                      alt={m.name}
                      width={50}
                      height={50}
                      draggable={false}
                    />
                  </div>
                  <strong className="dev-gallery-name">{m.name}</strong>
                  <code>{m.id}</code>
                  <span>POD {m.power} · SIG {m.stealth}</span>
                  <div className="dev-gallery-biomes">
                    {(m.biomes ?? []).map((b) => (
                      <span key={b} className={`dev-bio-tag is-${b.toLowerCase()}`}>
                        {biomeShort[b]}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <section className="dev-gallery-section">
        <h3>Mini-Bosses 2×2 ({MINIBOSS_CATALOG.length})</h3>
        <div className="dev-gallery-grid is-minibosses">
          {MINIBOSS_CATALOG.map((mb) => (
            <div key={mb.id} className="dev-gallery-card is-miniboss">
              <div className="dev-tile-bg">
                {isMiniBossVisual(mb.visualId) ? (
                  <MiniBossSvg
                    visualId={mb.visualId}
                    width={78}
                    height={78}
                    standalone
                  />
                ) : (
                  <img
                    src={getMonsterSpritePath(mb.visualId)}
                    alt={mb.name}
                    width={68}
                    height={68}
                    draggable={false}
                  />
                )}
              </div>
              <strong className="dev-gallery-name">{mb.name}</strong>
              <code>{mb.id}</code>
              <span>2×2 · T{mb.tier} · POD {mb.power}</span>
              <div className="dev-gallery-biomes">
                {mb.biomes.map((b) => (
                  <span key={b} className={`dev-bio-tag is-${b.toLowerCase()}`}>
                    {biomeShort[b]}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="dev-gallery-section">
        <h3>Bosses Colosales 3×3 ({bosses.length})</h3>
        <div className="dev-gallery-grid is-bosses">
          {bosses.map((b) => (
            <div key={b.id} className="dev-gallery-card is-boss">
              <div className="dev-tile-bg is-alt">
                {isColossalBossVisual(b.visualId) ? (
                  <ColossalBossSvg
                    visualId={b.visualId}
                    width={110}
                    height={110}
                    standalone
                  />
                ) : (
                  <img
                    src={getMonsterSpritePath(b.visualId)}
                    alt={b.name}
                    width={76}
                    height={76}
                    draggable={false}
                  />
                )}
              </div>
              <strong className="dev-gallery-name">{b.name}</strong>
              <code>{b.id}</code>
              <span>3×3 · T{b.tier} · POD {b.power}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="dev-gallery-section">
        <h3>Ítems ({CONSUMABLE_ITEM_IDS.length})</h3>
        <div className="dev-gallery-grid">
          {CONSUMABLE_ITEM_IDS.map((id) => (
            <div key={id} className="dev-gallery-card">
              <ConsumableGlyph itemId={id} size={34} />
              <code>{id}</code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
