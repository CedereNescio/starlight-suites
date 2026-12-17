import React, { useState } from 'react';
import {
  X,
  Star,
  ArrowUpCircle,
  Move,
  Trash2,
  Sparkles,
  ZoomIn,
  Paintbrush,
  Check,
} from 'lucide-react';
import { GameState, RoomDecorId, RoomInstance } from '../game/types';
import { ROOM_DECOR_LIST, ROOMS, getUpgradeCost, assetUrl } from '../game/data';
import { ART_ASSETS_READY } from '../game/artConfig';
import {
  findMergeablePartner,
  getRecruitedCameosForRoom,
  getRoomRentPayout,
} from '../game/store';
import { RoomDecorOverlay } from './RoomDecorOverlay';

interface RoomInspectorModalProps {
  state: GameState;
  room: RoomInstance;
  onUpgrade: () => void;
  onMergeRooms: () => void;
  onSelectDecor: (decorId: RoomDecorId) => void;
  onZoomIn: () => void;
  onStartMove: () => void;
  onDemolish: () => void;
  onClose: () => void;
}

export const RoomInspectorModal: React.FC<RoomInspectorModalProps> = ({
  state,
  room,
  onUpgrade,
  onMergeRooms,
  onSelectDecor,
  onZoomIn,
  onStartMove,
  onDemolish,
  onClose,
}) => {
  const [tab, setTab] = useState<'info' | 'decorate'>('info');
  const def = ROOMS[room.roomId];
  const currentPayout = getRoomRentPayout(state, room);
  const recruitedCameos = getRecruitedCameosForRoom(state, room.roomId);
  const upgradeCost = getUpgradeCost(room.roomId, room.star);
  const canAffordUpgrade =
    !!upgradeCost &&
    state.cash >= upgradeCost.cash &&
    state.goldBars >= upgradeCost.goldBars;

  const mergeMatch = findMergeablePartner(state, room);
  const mergeResultDef = mergeMatch ? ROOMS[mergeMatch.recipe.resultRoomId] : null;
  const activeDecor: RoomDecorId = room.decor ?? 'classic';
  const refund = Math.round(def.cost * 0.5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 safe-modal-inset bg-[#1B1210]/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] max-h-full flex flex-col bg-[#FFF8EB] cartoon-panel rounded-3xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
        data-testid="modal-room-inspector"
      >
        {/* Preview Banner */}
        <div
          className="relative h-28 shrink-0 flex items-center justify-center border-b-[3px] border-[#2D1E1A]"
          style={{ backgroundColor: def.accentBg }}
        >
          {ART_ASSETS_READY ? (
            <img
              src={assetUrl(def.assetFile)}
              alt={def.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-5xl">{def.emoji}</span>
          )}
          <RoomDecorOverlay decor={room.decor} zoom />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room inspector"
            className="absolute top-2.5 right-2.5 z-20 flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF8EB] cartoon-border-sm cursor-pointer"
          >
            <X className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />
          </button>
          <div className="absolute bottom-2 left-3 z-20 flex items-center gap-1 bg-[#2D1E1A] rounded-full px-2.5 py-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= room.star
                    ? 'fill-[#FACC15] text-[#FACC15]'
                    : 'text-white/30'
                }`}
              />
            ))}
          </div>
          {def.isCombo && (
            <span className="absolute bottom-2 right-3 z-20 bg-gradient-to-r from-[#FEF08A] to-[#F59E0B] border-2 border-[#2D1E1A] rounded-full px-2.5 py-0.5 font-display font-black text-[10px] text-[#2D1E1A]">
              ★ COMBO VENUE
            </span>
          )}
        </div>

        {/* Info / Decorate (Gold) Tabs */}
        {room.state === 'open' && (
          <div className="grid grid-cols-2 gap-2 px-4 pt-3 pb-1 shrink-0">
            <button
              type="button"
              onClick={() => setTab('info')}
              data-testid="inspector-tab-info"
              className={`min-h-[44px] rounded-xl font-display font-bold text-xs cartoon-border-sm cursor-pointer transition-colors ${
                tab === 'info'
                  ? 'bg-[#F97316] text-white'
                  : 'bg-white text-[#2D1E1A]'
              }`}
            >
              Room Details
            </button>
            <button
              type="button"
              onClick={() => setTab('decorate')}
              data-testid="inspector-tab-decorate"
              className={`min-h-[44px] rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1 cartoon-border-sm cursor-pointer transition-colors ${
                tab === 'decorate'
                  ? 'bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#2D1E1A]'
                  : 'bg-white text-[#2D1E1A]'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5 stroke-[2.5]" />
              Decorate (Gold)
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 pt-2.5">
          {tab === 'decorate' ? (
            <div className="space-y-2.5" data-testid="inspector-decorate-panel">
              <div className="text-xs font-extrabold text-[#6B4F44]">
                Customize this room&apos;s trim &amp; lighting for a permanent{' '}
                <span className="text-[#15803D]">+10% Rent Bonus</span>!
              </div>

              {ROOM_DECOR_LIST.map((dec) => {
                const isActive = activeDecor === dec.id;
                const isUnlocked =
                  dec.id === 'classic' || Boolean(room.unlockedDecors?.includes(dec.id));
                const canAfford = state.goldBars >= dec.costGold;

                return (
                  <div
                    key={dec.id}
                    className={`flex items-center gap-2.5 rounded-2xl p-2.5 cartoon-border-sm ${
                      isActive ? 'bg-[#FEF9C3]' : 'bg-white'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 shrink-0 rounded-xl border-2 border-[#2D1E1A] bg-gradient-to-br ${dec.previewGradient} flex items-center justify-center`}
                    >
                      {isActive && <Check className="w-5 h-5 text-[#2D1E1A] stroke-[3]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-bold text-xs text-[#2D1E1A]">
                        {dec.name}
                      </div>
                      <div className="text-[10px] font-bold text-[#6B4F44] leading-snug">
                        {dec.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isActive || (!isUnlocked && !canAfford)}
                      onClick={() => onSelectDecor(dec.id)}
                      data-testid={`btn-decor-${dec.id}`}
                      className={`shrink-0 min-h-[44px] min-w-[72px] px-2.5 rounded-xl font-display font-bold text-xs cartoon-btn cursor-pointer ${
                        isActive
                          ? 'bg-[#22C55E] text-white cursor-default'
                          : isUnlocked
                            ? 'bg-[#38BDF8] text-[#2D1E1A]'
                            : canAfford
                              ? 'bg-[#FACC15] text-[#2D1E1A]'
                              : 'bg-[#E5E7EB] text-[#6B7280] opacity-70 cursor-not-allowed'
                      }`}
                    >
                      {isActive ? 'Active' : isUnlocked ? 'Equip' : `${dec.costGold} Gold`}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <h3 className="font-display font-bold text-xl text-[#2D1E1A]">{def.name}</h3>
              <p className="text-xs font-bold text-[#6B4F44] mt-0.5">{def.description}</p>

              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {def.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 bg-[#FEF3C7] cartoon-border-sm rounded-full px-2.5 py-0.5 text-[11px] font-black text-[#78350F]"
                  >
                    <Sparkles className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>

              {recruitedCameos.length > 0 && (
                <div
                  className="mt-2.5 flex flex-wrap gap-1.5"
                  data-testid="inspector-cameo-badges"
                >
                  {recruitedCameos.map((cameo) => (
                    <div
                      key={cameo.id}
                      className="inline-flex items-center gap-1.5 bg-[#DCFCE7] cartoon-border-sm rounded-full pl-1 pr-2.5 py-0.5"
                    >
                      <img
                        src={assetUrl(cameo.assetFile)}
                        alt={cameo.name}
                        className="w-6 h-6 rounded-full bg-white border border-[#2D1E1A] object-contain"
                      />
                      <span className="text-[10.5px] font-black text-[#14532D]">
                        {cameo.name} (+{cameo.rentBonusPct}% Rent)
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 bg-[#FEF3C7]/70 cartoon-border-sm rounded-2xl p-2.5 text-center">
                <div>
                  <div className="text-[10px] font-black text-[#6B4F44] uppercase">Rent Payout</div>
                  <div className="font-display font-bold text-lg text-[#15803D]">
                    ${currentPayout}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-black text-[#6B4F44] uppercase">Cycle Time</div>
                  <div className="font-display font-bold text-lg text-[#2D1E1A]">
                    {def.rentCycleSec}s
                  </div>
                </div>
              </div>

              {/* Glowing Gold Same-Floor ★3 Room Merge CTA */}
              {mergeMatch && mergeResultDef && (
                <button
                  type="button"
                  onClick={onMergeRooms}
                  data-testid="btn-merge-rooms"
                  className="mt-3 w-full min-h-[52px] py-2.5 px-3 rounded-2xl bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#F59E0B] text-[#2D1E1A] cartoon-btn cursor-pointer flex flex-col items-center justify-center shadow-[0_0_16px_rgba(250,204,21,0.6)]"
                >
                  <span className="flex items-center gap-1.5 font-display font-bold text-sm">
                    <Sparkles className="w-4 h-4 fill-[#FFF8EB] stroke-[2.5]" />
                    ✨ Merge Rooms!
                  </span>
                  <span className="text-[10.5px] font-black text-[#78350F]">
                    Fuse into {mergeResultDef.name} (+40% Payout)
                  </span>
                </button>
              )}

              {/* Upgrade Action */}
              {upgradeCost ? (
                <button
                  type="button"
                  onClick={onUpgrade}
                  disabled={!canAffordUpgrade}
                  data-testid="btn-upgrade-room"
                  className={`mt-3 w-full min-h-[46px] py-3 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 cartoon-btn cursor-pointer ${
                    canAffordUpgrade
                      ? 'bg-[#22C55E] text-white'
                      : 'bg-[#E5E7EB] text-[#6B7280] opacity-75 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-5 h-5 stroke-[2.5]" />
                  <span>
                    Upgrade to ★{room.star + 1} (${upgradeCost.cash}
                    {upgradeCost.goldBars > 0 ? ` + ${upgradeCost.goldBars} Gold` : ''})
                  </span>
                </button>
              ) : (
                <div className="mt-3 w-full py-2.5 rounded-2xl bg-[#FEF08A] cartoon-border-sm text-center font-display font-bold text-sm text-[#78350F]">
                  ★ MAX LEVEL (★3) ★
                </div>
              )}

              {/* Zoom Into 2.5D Room Diorama */}
              <button
                type="button"
                onClick={onZoomIn}
                data-testid="btn-zoom-room"
                className="mt-2.5 w-full min-h-[44px] py-2.5 rounded-xl bg-[#FEF08A] text-[#2D1E1A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
              >
                <ZoomIn className="w-4 h-4 stroke-[2.5]" />
                Zoom Into Room (2.5D View)
              </button>

              {/* Move & Demolish */}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onStartMove}
                  className="min-h-[44px] py-2.5 rounded-xl bg-[#38BDF8] text-[#2D1E1A] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
                >
                  <Move className="w-4 h-4 stroke-[2.5]" />
                  Move Room
                </button>
                <button
                  type="button"
                  onClick={onDemolish}
                  className="min-h-[44px] py-2.5 rounded-xl bg-[#FCA5A5] text-[#7F1D1D] font-display font-bold text-xs flex items-center justify-center gap-1.5 cartoon-btn cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 stroke-[2.5]" />
                  Demolish (+${refund})
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
