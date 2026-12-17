import React, { useState } from 'react';
import { X, Star, Sparkles, CheckCircle2, Lock, Shirt } from 'lucide-react';
import { GameState, VipDefinition, VipId } from '../game/types';
import {
  BUILDABLE_ROOM_LIST,
  COMBO_RECIPES,
  VIP_ALT_OUTFIT_COST_GOLD,
  VIP_ALT_TIP_BONUS_PCT,
  VIP_LIST,
  VIP_RENT_BONUS_PCT,
  assetUrl,
  getVipActiveAssetFile,
} from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import { getUniqueOpenRoomTypes } from '../game/store';
import { getVarietySpawnChanceBonus, isVipEligible } from '../game/vipLogic';

type VipFilter = 'all' | 'unlocked' | 'locked';

interface VipGuestbookModalProps {
  state: GameState;
  onUnlockVipAlt: (vipId: VipId) => void;
  onToggleVipAlt: (vipId: VipId) => void;
  onClose: () => void;
}

export const VipGuestbookModal: React.FC<VipGuestbookModalProps> = ({
  state,
  onUnlockVipAlt,
  onToggleVipAlt,
  onClose,
}) => {
  const [selectedVip, setSelectedVip] = useState<VipDefinition | null>(null);
  const [filter, setFilter] = useState<VipFilter>('all');
  const discoveredSet = new Set(state.discoveredVips);
  const unlockedAltsSet = new Set(state.unlockedVipAlts ?? []);
  const equippedAltsSet = new Set(state.equippedVipAlts ?? []);
  const uniqueCount = getUniqueOpenRoomTypes(state).size;
  const varietyBonus = getVarietySpawnChanceBonus(state);
  const rentBonus = state.discoveredVips.length * VIP_RENT_BONUS_PCT;
  const totalVips = VIP_LIST.length;
  const totalRooms = BUILDABLE_ROOM_LIST.length;
  const unlockedCount = state.discoveredVips.length;
  const lockedCount = Math.max(0, totalVips - unlockedCount);
  const discoveredCombosCount = (state.discoveredCombos ?? []).length;

  const filteredVips = VIP_LIST.filter((vip) => {
    const isUnlocked = discoveredSet.has(vip.id);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  const selectedVipUnlocked = selectedVip ? discoveredSet.has(selectedVip.id) : false;
  const selectedVipHasAlt = Boolean(selectedVip?.altAssetFile);
  const selectedVipAltUnlocked = selectedVip ? unlockedAltsSet.has(selectedVip.id) : false;
  const selectedVipAltEquipped = selectedVip ? equippedAltsSet.has(selectedVip.id) : false;
  const selectedVipAssetFile = selectedVip
    ? getVipActiveAssetFile(selectedVip.id, state.equippedVipAlts)
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B1210]/70 backdrop-blur-[2px] safe-sheet-pt"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-full flex flex-col bg-[#FFF8EB] cartoon-panel rounded-t-3xl border-b-0 overflow-hidden animate-pop-in safe-sheet-pb"
        onClick={(e) => e.stopPropagation()}
        data-testid="modal-vip-guestbook"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 bg-gradient-to-r from-[#EF4444] to-[#DC2626] border-b-[3px] border-[#2D1E1A]">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#FDE047] cartoon-border-sm flex items-center justify-center">
              <Star className="w-6 h-6 fill-[#EF4444] text-[#2D1E1A] stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-white text-stroke-sm leading-tight">
                VIP Guestbook
              </h2>
              <p className="text-[11px] font-extrabold text-[#FEF08A]">
                {unlockedCount}/{totalVips} Celebrities • +{rentBonus}% Global Rent
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close VIP Guestbook"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
        </div>

        {/* Hotel Variety Meter + Combos Discovered Tracker */}
        <div className="px-4 py-2.5 bg-[#FEF3C7] border-b-2 border-[#2D1E1A]/20">
          <div className="flex items-center justify-between gap-2 text-xs font-black text-[#2D1E1A] mb-1">
            <span className="flex items-center gap-1 truncate">
              <Sparkles className="w-3.5 h-3.5 fill-[#F59E0B] shrink-0" />
              Variety ({uniqueCount}/{totalRooms}) • +{varietyBonus}% Luck
            </span>
            <span
              data-testid="guestbook-combos-badge"
              className="shrink-0 bg-[#FFF8EB] border-2 border-[#2D1E1A] rounded-full px-2 py-0.5 text-[10px] font-black text-[#92400E]"
            >
              Combos {discoveredCombosCount}/{COMBO_RECIPES.length}
            </span>
          </div>
          <div className="w-full h-3 bg-[#2D1E1A] rounded-full p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#F59E0B] via-[#FACC15] to-[#22C55E] rounded-full transition-all"
              style={{ width: `${Math.min(100, (uniqueCount / totalRooms) * 100)}%` }}
            />
          </div>
        </div>

        {/* Filter Pills (shown in grid view) */}
        {!selectedVip && (
          <div className="grid grid-cols-3 gap-2 px-3 pt-2.5 pb-1 bg-[#FFF8EB]">
            {(
              [
                { id: 'all', label: `All (${totalVips})` },
                { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
                { id: 'locked', label: `Locked (${lockedCount})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                data-testid={`guestbook-filter-${pill.id}`}
                className={`min-h-[44px] px-2 rounded-xl font-display font-bold text-xs cartoon-border-sm cursor-pointer transition-colors ${
                  filter === pill.id
                    ? 'bg-[#EF4444] text-white'
                    : 'bg-white text-[#2D1E1A]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {/* Selected VIP Detail Drawer or 2-Column Grid */}
        {selectedVip ? (
          <div className="flex-1 overflow-y-auto p-4">
            <button
              type="button"
              onClick={() => setSelectedVip(null)}
              className="mb-3 min-h-[44px] px-3 py-1.5 rounded-xl bg-[#FDE68A] cartoon-border-sm font-display font-bold text-xs cursor-pointer"
            >
              ← Back to All VIPs
            </button>

            <div className="bg-white cartoon-border rounded-2xl p-4 text-center">
              <div
                className="relative mx-auto w-28 h-28 rounded-2xl cartoon-border-sm flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: `${selectedVip.accentColor}40` }}
              >
                {ART_ASSETS_READY ? (
                  <img
                    src={assetUrl(selectedVipAssetFile)}
                    alt={selectedVip.name}
                    data-testid="guestbook-detail-sprite"
                    data-outfit={selectedVipAltEquipped ? 'deluxe' : 'classic'}
                    className={`h-24 w-auto object-contain ${
                      selectedVipUnlocked ? '' : 'brightness-0 opacity-80'
                    }`}
                  />
                ) : (
                  <span
                    className={`text-5xl ${
                      selectedVipUnlocked ? '' : 'brightness-0 opacity-60'
                    }`}
                  >
                    {selectedVip.emoji}
                  </span>
                )}
                {selectedVipAltEquipped && (
                  <span className="absolute top-1 right-1 bg-[#FACC15] border border-[#2D1E1A] rounded-full px-1.5 py-0.5 text-[8px] font-black text-[#2D1E1A]">
                    DELUXE
                  </span>
                )}
              </div>

              {selectedVipUnlocked ? (
                <>
                  <h3 className="font-display font-bold text-2xl text-[#2D1E1A] mt-3">
                    {selectedVip.name}
                  </h3>
                  <div className="text-xs font-extrabold text-[#B45309]">
                    {selectedVip.parodyOf}
                  </div>
                  <div className="flex justify-center gap-0.5 my-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-[#FACC15] text-[#2D1E1A]" />
                    ))}
                  </div>
                  <p className="text-xs font-bold text-[#5C4033]">{selectedVip.bio}</p>
                  <blockquote className="mt-3 bg-[#FEF3C7] cartoon-border-sm rounded-xl p-3 text-xs font-extrabold italic text-[#2D1E1A]">
                    &ldquo;{selectedVip.reviewQuote}&rdquo;
                  </blockquote>

                  {/* Deluxe Alternate Outfit Unlock & Switcher */}
                  {selectedVipHasAlt && (
                    <div
                      data-testid="vip-deluxe-outfit-box"
                      className="mt-3.5 bg-gradient-to-br from-[#FEF9C3] to-[#FDE68A] cartoon-border-sm rounded-2xl p-3 text-left"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <Shirt className="w-4 h-4 text-[#92400E] stroke-[2.5]" />
                          <span className="font-display font-bold text-xs text-[#2D1E1A]">
                            Deluxe: {selectedVip.altOutfitName}
                          </span>
                        </div>
                        <span className="bg-[#22C55E] text-white border border-[#2D1E1A] rounded-full px-2 py-0.5 text-[9.5px] font-black">
                          +{VIP_ALT_TIP_BONUS_PCT}% VIP Tip
                        </span>
                      </div>

                      {selectedVipAltUnlocked ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedVipAltEquipped) onToggleVipAlt(selectedVip.id);
                            }}
                            data-testid="btn-outfit-classic"
                            className={`min-h-[44px] rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer ${
                              !selectedVipAltEquipped
                                ? 'bg-[#2D1E1A] text-[#FDE047]'
                                : 'bg-white text-[#2D1E1A]'
                            }`}
                          >
                            Classic Outfit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!selectedVipAltEquipped) onToggleVipAlt(selectedVip.id);
                            }}
                            data-testid="btn-outfit-deluxe"
                            className={`min-h-[44px] rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer ${
                              selectedVipAltEquipped
                                ? 'bg-gradient-to-r from-[#F59E0B] to-[#EC4899] text-white'
                                : 'bg-white text-[#2D1E1A]'
                            }`}
                          >
                            ✨ Deluxe Outfit
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={state.goldBars < VIP_ALT_OUTFIT_COST_GOLD}
                          onClick={() => onUnlockVipAlt(selectedVip.id)}
                          data-testid={`btn-unlock-alt-${selectedVip.id}`}
                          className={`w-full min-h-[46px] rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer flex items-center justify-center gap-1.5 ${
                            state.goldBars >= VIP_ALT_OUTFIT_COST_GOLD
                              ? 'bg-gradient-to-r from-[#FACC15] to-[#F97316] text-[#2D1E1A]'
                              : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
                          }`}
                        >
                          <Sparkles className="w-4 h-4 stroke-[2.5]" />
                          Unlock Deluxe Outfit ({VIP_ALT_OUTFIT_COST_GOLD} Gold)
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h3 className="font-display font-bold text-2xl text-[#2D1E1A] mt-3">
                    Mystery VIP
                  </h3>
                  <p className="text-xs font-bold text-[#6B4F44] mt-1">
                    Build their wishlist rooms to attract this celebrity to your tower!
                  </p>
                  <div className="mt-3 bg-[#FEF3C7] cartoon-border-sm rounded-xl p-3 text-left">
                    <div className="text-[10px] font-black uppercase text-[#92400E] mb-1">
                      Wishlist Hint
                    </div>
                    <div className="text-xs font-extrabold text-[#2D1E1A]">
                      {selectedVip.wishlistText}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2.5 content-start">
            {filteredVips.length === 0 ? (
              <div className="col-span-2 py-8 text-center text-xs font-extrabold text-[#6B4F44]">
                {filter === 'unlocked'
                  ? 'No celebrities discovered yet—build themed rooms to attract your first VIP!'
                  : 'You discovered every single celebrity!'}
              </div>
            ) : (
              filteredVips.map((vip) => {
                const unlocked = discoveredSet.has(vip.id);
                const eligible = isVipEligible(state, vip.id);
                const hasAlt = Boolean(vip.altAssetFile);
                const altEquipped = equippedAltsSet.has(vip.id);
                const cardAssetFile = getVipActiveAssetFile(vip.id, state.equippedVipAlts);

                return (
                  <button
                    key={vip.id}
                    type="button"
                    onClick={() => setSelectedVip(vip)}
                    data-testid={`guestbook-card-${vip.id}`}
                    data-unlocked={unlocked ? 'true' : 'false'}
                    className={`relative flex flex-col items-center text-center rounded-2xl p-2.5 cartoon-border-sm cursor-pointer transition-transform active:scale-[0.98] ${
                      unlocked
                        ? 'bg-white'
                        : eligible
                          ? 'bg-[#FEF9C3]'
                          : 'bg-[#F3F4F6]'
                    }`}
                  >
                    {/* Status Badge */}
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5">
                      {unlocked && hasAlt && (
                        <span
                          title="Deluxe Outfit available"
                          className={`rounded-full px-1 py-0.5 text-[8px] font-black border border-[#2D1E1A] ${
                            altEquipped
                              ? 'bg-[#FACC15] text-[#2D1E1A]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {altEquipped ? '★DLX' : '✨'}
                        </span>
                      )}
                      {unlocked ? (
                        <CheckCircle2 className="w-4 h-4 fill-[#22C55E] text-[#2D1E1A]" />
                      ) : eligible ? (
                        <span className="bg-[#FACC15] border border-[#2D1E1A] rounded-full px-1.5 py-0.5 text-[8px] font-black text-[#2D1E1A]">
                          READY!
                        </span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#6B7280]" />
                      )}
                    </div>

                    {/* Portrait / Silhouette */}
                    <div
                      className="w-20 h-20 rounded-xl border-2 border-[#2D1E1A] flex items-center justify-center overflow-hidden mb-1.5"
                      style={{
                        backgroundColor: unlocked ? `${vip.accentColor}45` : '#E5E7EB',
                      }}
                    >
                      {ART_ASSETS_READY ? (
                        <img
                          src={assetUrl(cardAssetFile)}
                          alt={unlocked ? vip.name : 'Locked VIP'}
                          className={`h-[72px] w-auto object-contain ${
                            unlocked ? '' : 'brightness-0 opacity-75'
                          }`}
                        />
                      ) : (
                        <span className={`text-4xl ${unlocked ? '' : 'brightness-0 opacity-60'}`}>
                          {vip.emoji}
                        </span>
                      )}
                    </div>

                    <div className="font-display font-bold text-xs text-[#2D1E1A] leading-tight">
                      {unlocked ? vip.name : '???'}
                    </div>

                    {unlocked ? (
                      <p className="text-[10px] font-bold text-[#6B4F44] leading-snug mt-1 italic">
                        &ldquo;{vip.reviewQuote}&rdquo;
                      </p>
                    ) : (
                      <p className="text-[10px] font-bold text-[#5C4033] leading-snug mt-1">
                        {vip.wishlistText}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
