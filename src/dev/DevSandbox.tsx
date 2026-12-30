import { useState } from 'react';
import {
  ALL_BIOME_IDS,
  BOSS_CATALOG,
  CONSUMABLE_ITEM_IDS,
  JOB_LIST,
  MONSTER_CATALOG,
  getHeroPortraitPath,
  getHeroSpritePath,
  getMonsterSpritePath,
} from '../engine';
import type { BiomeId, BiomeTier } from '../engine';
import { GnomeMerchantSvg } from '../components/GnomeMerchantSvg';
import { ConsumableGlyph, GoldCoinIcon } from '../components/InventoryBar';

export interface DevSandboxActions {
  applyPreset: (mode: 'shop' | 'shop-ghost' | 'levelup' | 'affixes') => void;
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
        </div>
      )}
    </div>
  );
}

export function DevSpriteGallery({ onClose }: { onClose: () => void }) {
  const bosses = Object.values(BOSS_CATALOG);

  return (
    <div className="dev-sprite-gallery" role="region" aria-label="Dev Sprite Gallery">
      <div className="dev-gallery-head">
        <div>
          <h2>DEV Sprite Gallery</h2>
          <p>Héroes, Monstruos, Bosses, Mercader Gnomo e Ítems</p>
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
                <img src={getHeroSpritePath(job.id)} alt={job.name} width={44} height={44} />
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

      <section className="dev-gallery-section">
        <h3>Monstruos ({MONSTER_CATALOG.length})</h3>
        <div className="dev-gallery-grid">
          {MONSTER_CATALOG.map((m) => (
            <div key={m.id} className="dev-gallery-card">
              <img
                src={getMonsterSpritePath(m.visualId)}
                alt={m.name}
                width={48}
                height={48}
                draggable={false}
              />
              <code>{m.id}</code>
              <span>T{m.tier} · POD {m.power}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="dev-gallery-section">
        <h3>Bosses ({bosses.length})</h3>
        <div className="dev-gallery-grid">
          {bosses.map((b) => (
            <div key={b.id} className="dev-gallery-card is-boss">
              <img
                src={getMonsterSpritePath(b.visualId)}
                alt={b.name}
                width={54}
                height={54}
                draggable={false}
              />
              <code>{b.id}</code>
              <span>T{b.tier} · POD {b.power}</span>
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
