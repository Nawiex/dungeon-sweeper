import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { getItemSellPrice } from '../engine';
import type { GameState, ShopOffer } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { LockpickDockIcon } from './ActionDock';
import { GnomeMerchantSvg } from './GnomeMerchantSvg';
import { ConsumableGlyph, GoldCoinIcon } from './InventoryBar';

interface ShopOverlayProps {
  state: GameState;
  isMultiplayer?: boolean;
  isTouchMode?: boolean;
  onBuyOffer: (offerId: string) => void;
  onSellSlot: (slotIndex: number) => void;
  onFinishShop: () => void;
}

function ShopOfferIcon({ offer }: { offer: ShopOffer }) {
  if (offer.kind === 'lockpicks') {
    return <LockpickDockIcon size={32} />;
  }
  if (offer.kind === 'rest_heal') {
    return (
      <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true">
        <path
          d="M18 30 C18 30 6 22.5 6 14.2 C6 10.2 9.2 7.2 13 7.2 C15.2 7.2 17 8.4 18 10.1 C19 8.4 20.8 7.2 23 7.2 C26.8 7.2 30 10.2 30 14.2 C30 22.5 18 30 18 30 Z"
          fill="rgba(44, 234, 163, 0.25)"
          stroke="#2ceaa3"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M18 13 L18 23 M13 18 L23 18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (offer.kind === 'magic_pouch') {
    return (
      <svg viewBox="0 0 32 32" width="34" height="34" fill="none" aria-hidden="true">
        <rect x="6" y="11" width="20" height="16" rx="5" fill="#d97706" stroke="#fef08a" strokeWidth="1.9" />
        <path d="M10 11 L12 6 H20 L22 11" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.6" />
        <path d="M16 15 V23 M12 19 H20" stroke="#fef9c3" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (offer.itemId) {
    return <ConsumableGlyph itemId={offer.itemId} size={34} />;
  }
  return <GoldCoinIcon size={30} />;
}

export function ShopOverlay({
  state,
  isMultiplayer = false,
  isTouchMode = false,
  onBuyOffer,
  onSellSlot,
  onFinishShop,
}: ShopOverlayProps) {
  const { t } = useI18n();
  const sh = t.inGame.shop;
  const inv = t.inGame.inventory;
  const hero = state.hero;
  const offers = state.shopOffers.length > 0 ? state.shopOffers : hero.shopInventory ?? [];
  const nextFloor = state.floor + 1;
  const isReadyMp = isMultiplayer && hero.shopReady;
  const [selectedInvIdx, setSelectedInvIdx] = useState<number | null>(null);

  useEffect(() => {
    if (selectedInvIdx !== null && !hero.inventory[selectedInvIdx]) {
      setSelectedInvIdx(null);
    }
  }, [hero.inventory, selectedInvIdx]);

  const inventorySlots = Array.from(
    { length: hero.inventorySlots },
    (_, idx) => hero.inventory[idx] ?? null,
  );
  const usedSlots = hero.inventory.filter(Boolean).length;
  const selectedItemId = selectedInvIdx !== null ? hero.inventory[selectedInvIdx] ?? null : null;
  const selectedSellPrice = selectedItemId ? getItemSellPrice(selectedItemId) : 0;

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
    >
      <motion.div
        className="shop-modal"
        initial={{ scale: 0.96, y: 10, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label={sh.title}
      >
        {/* Header Bar with Animated Gnome Merchant */}
        <div className="shop-head">
          <div className="shop-merchant-head">
            <GnomeMerchantSvg size={isTouchMode ? 44 : 58} />
            <div className="shop-head-titles">
              <span className="shop-eyebrow">{sh.eyebrow(state.floor)}</span>
              <div className="shop-title-row">
                <h2 className="shop-title">{sh.title}</h2>
                {(state.lastFloorClearXp > 0 || state.lastFloorClearGold > 0) && (
                  <span className="shop-bonus-pill">
                    {sh.nextFloorBonus(state.lastFloorClearXp, state.lastFloorClearGold)}
                  </span>
                )}
              </div>
              <span className="shop-merchant-greeting">
                “{sh.greetings[Math.abs(state.floor) % sh.greetings.length]}”
              </span>
            </div>
          </div>

          <div className="shop-head-right">
            <div className="shop-gold-pill" aria-label={sh.goldBadge(hero.gold)}>
              <GoldCoinIcon size={17} />
              <strong>{hero.gold}</strong>
            </div>

            {!isReadyMp && (
              <button
                type="button"
                className="flat-cta is-cyan shop-ready-btn"
                onClick={onFinishShop}
              >
                {sh.readyBtn(nextFloor)}
              </button>
            )}
          </div>
        </div>

        {/* Ghost Revival Banner */}
        {hero.isGhost && (
          <div className={`shop-ghost-banner ${hero.pendingPhoenixShopRevive ? 'is-queued' : ''}`}>
            <span>
              {hero.pendingPhoenixShopRevive
                ? sh.ghostReviveQueued(nextFloor)
                : sh.ghostBanner}
            </span>
          </div>
        )}

        {isReadyMp ? (
          <div className="mp-campfire-wait-box">
            <strong>{sh.waitingTitle}</strong>
            <div className="mp-campfire-status-row">
              {state.party.map((m) => (
                <span
                  key={m.id}
                  className={`mp-ready-pill ${m.shopReady ? 'is-ready' : 'is-waiting'}`}
                >
                  {m.name}: {m.shopReady ? sh.readyTag : sh.shoppingTag}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="shop-layout">
            {/* Left: 6 Shop Offers (always all visible; unaffordable dimmed) */}
            <div className="shop-grid-6">
              {offers.map((offer) => {
                const isGhostPhoenix = Boolean(
                  offer.isGhostPhoenixGuarantee || (hero.isGhost && offer.itemId === 'phoenix_feather'),
                );
                const meta =
                  offer.kind === 'lockpicks'
                    ? {
                        name: sh.services.lockpicks.name,
                        shortTag: sh.services.lockpicks.shortTag,
                        desc: sh.services.lockpicks.desc,
                      }
                    : offer.kind === 'rest_heal'
                      ? {
                          name: sh.services.rest_heal.name,
                          shortTag: sh.services.rest_heal.shortTag,
                          desc: sh.services.rest_heal.desc,
                        }
                      : offer.kind === 'magic_pouch'
                        ? {
                            name: sh.services.magic_pouch.name,
                            shortTag: sh.services.magic_pouch.shortTag,
                            desc: sh.services.magic_pouch.desc,
                          }
                        : offer.itemId
                          ? {
                              name: inv.items[offer.itemId].name,
                              shortTag: inv.items[offer.itemId].shortTag,
                              desc: inv.items[offer.itemId].shortDesc,
                            }
                          : { name: '?', shortTag: '', desc: '' };

                const needsInvSpace =
                  offer.kind === 'consumable' && !(hero.isGhost && offer.itemId === 'phoenix_feather');
                const bagFull = needsInvSpace && usedSlots >= hero.inventorySlots;
                const canAfford = hero.gold >= offer.price;
                const disabled = offer.sold || !canAfford || bagFull;

                return (
                  <button
                    key={offer.offerId}
                    type="button"
                    className={`shop-card ${offer.sold ? 'is-sold' : ''} ${
                      !offer.sold && !canAfford ? 'is-unaffordable' : ''
                    } ${!offer.sold && canAfford && bagFull ? 'is-bag-full' : ''} ${
                      isGhostPhoenix ? 'is-ghost-phoenix' : ''
                    }`}
                    disabled={disabled}
                    onClick={() => onBuyOffer(offer.offerId)}
                    title={meta.desc}
                  >
                    {offer.sold && <span className="shop-sold-ribbon">{sh.soldBadge}</span>}
                    {!offer.sold && isGhostPhoenix && (
                      <span className="shop-phoenix-pill">{sh.ghostPhoenixBadge}</span>
                    )}
                    <div className="shop-card-icon">
                      <ShopOfferIcon offer={offer} />
                    </div>
                    <div className="shop-card-meta">
                      <strong className="shop-card-name">{meta.name}</strong>
                      <span className="shop-card-tag">{meta.shortTag}</span>
                    </div>
                    <div
                      className={`shop-price-pill ${
                        !offer.sold && !canAfford ? 'is-short' : ''
                      }`}
                    >
                      <GoldCoinIcon size={13} />
                      <span>{offer.price}</span>
                    </div>
                    {!offer.sold && bagFull && canAfford && (
                      <span className="shop-warn-tag">{sh.invFull}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right: Personal Inventory Sell Panel */}
            <aside className="shop-inv-panel" aria-label={sh.invTitle(usedSlots, hero.inventorySlots)}>
              <div className="shop-inv-head">
                <strong>{sh.invTitle(usedSlots, hero.inventorySlots)}</strong>
                <span className="shop-sell-hint">
                  {isTouchMode ? sh.sellHintTouch : sh.sellHintPc}
                </span>
              </div>

              <div className="shop-inv-grid">
                {inventorySlots.map((itemId, idx) => {
                  const isSelected = selectedInvIdx === idx && itemId !== null;
                  const sellPrice = itemId ? getItemSellPrice(itemId) : 0;
                  const copy = itemId ? inv.items[itemId] : null;
                  return (
                    <button
                      key={`shop-inv-${idx}`}
                      type="button"
                      className={`shop-inv-slot ${itemId ? 'has-item' : 'is-empty'} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                      disabled={!itemId}
                      onClick={() => {
                        if (!itemId) return;
                        setSelectedInvIdx((curr) => (curr === idx ? null : idx));
                      }}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (!itemId) return;
                        setSelectedInvIdx(null);
                        onSellSlot(idx);
                      }}
                      title={copy ? `${copy.name} (+${sellPrice})` : undefined}
                    >
                      {itemId && copy ? (
                        <>
                          <ConsumableGlyph itemId={itemId} size={isTouchMode ? 22 : 25} />
                          <span className="shop-inv-label">{copy.slotLabel}</span>
                          <span className="shop-inv-price">+{sellPrice}</span>
                        </>
                      ) : (
                        <span className="inv-empty-dot" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="shop-sell-action">
                {selectedInvIdx !== null && selectedItemId ? (
                  <button
                    type="button"
                    className="shop-sell-btn"
                    onClick={() => {
                      const idxToSell = selectedInvIdx;
                      setSelectedInvIdx(null);
                      onSellSlot(idxToSell);
                    }}
                  >
                    <GoldCoinIcon size={14} />
                    <span>{sh.sellBtn(selectedSellPrice)}</span>
                  </button>
                ) : (
                  <span className="shop-sell-placeholder">
                    {usedSlots === 0 ? sh.invEmpty : isTouchMode ? sh.sellHintTouch : sh.sellHintPc}
                  </span>
                )}
              </div>
            </aside>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
