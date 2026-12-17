import { ROOMS, VIP_LIST, VIPS } from './data';
import { getOpenRooms, getUniqueOpenRoomTypes } from './store';
import { GameState, RoomId, RoomInstance, VipDefinition, VipId } from './types';

function roomSatisfiesId(room: RoomInstance, targetId: RoomId): boolean {
  if (room.roomId === targetId) return true;
  const def = ROOMS[room.roomId];
  return Boolean(def?.sourceRoomIds?.includes(targetId));
}

export function isVipEligible(state: GameState, vipId: VipId): boolean {
  const vip = VIPS[vipId];
  const openRooms = getOpenRooms(state);
  const uniqueTypes = getUniqueOpenRoomTypes(state);

  if (uniqueTypes.size < vip.requirements.minUniqueTypes) {
    return false;
  }

  if (vip.requirements.roomIds) {
    for (const reqRoomId of vip.requirements.roomIds) {
      const hasRoom = openRooms.some((r) => roomSatisfiesId(r, reqRoomId));
      if (!hasRoom) return false;
    }
  }

  if (vip.requirements.minRoomStar) {
    const { roomId, star } = vip.requirements.minRoomStar;
    const hasStarRoom = openRooms.some((r) => roomSatisfiesId(r, roomId) && r.star >= star);
    if (!hasStarRoom) return false;
  }

  if (vip.requirements.requiredTag) {
    const reqTag = vip.requirements.requiredTag;
    const hasTag = openRooms.some((r) => ROOMS[r.roomId].tags.includes(reqTag));
    if (!hasTag) return false;
  }

  return true;
}

export function getEligibleVips(state: GameState): VipDefinition[] {
  return VIP_LIST.filter((vip) => isVipEligible(state, vip.id));
}

export function getVarietySpawnChanceBonus(state: GameState): number {
  return getUniqueOpenRoomTypes(state).size * 10; // +10% per unique room type
}

export function pickWeightedVipAndRoom(
  state: GameState
): { vip: VipDefinition; room: RoomInstance } | null {
  const eligible = getEligibleVips(state);
  if (eligible.length === 0) return null;

  const openRooms = getOpenRooms(state);
  if (openRooms.length === 0) return null;

  const discoveredSet = new Set(state.discoveredVips);
  const weighted: Array<{ vip: VipDefinition; weight: number }> = eligible.map((vip) => {
    const isUndiscovered = !discoveredSet.has(vip.id);
    const starBonus = openRooms
      .filter((r) => vip.favoriteRoomIds.some((fav) => roomSatisfiesId(r, fav)))
      .reduce((acc, r) => acc + (r.star - 1) * 0.5, 0);
    return {
      vip,
      weight: (isUndiscovered ? 3 : 1) + starBonus,
    };
  });

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  let chosen = weighted[0].vip;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      chosen = item.vip;
      break;
    }
  }

  const favRooms = openRooms.filter(
    (r) =>
      chosen.favoriteRoomIds.some((fav) => roomSatisfiesId(r, fav)) &&
      state.activeBurglar?.roomUid !== r.uid
  );
  const candidateRooms = favRooms.length > 0 ? favRooms : openRooms;
  const targetRoom = candidateRooms[Math.floor(Math.random() * candidateRooms.length)];

  return { vip: chosen, room: targetRoom };
}
