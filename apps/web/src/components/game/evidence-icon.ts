import {
  ChatCircleText,
  ClipboardText,
  Crane,
  CurrencyRub,
  DoorOpen,
  IdentificationBadge,
  Scales,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";
import type { EvidenceIcon } from "@lastcase/shared";

export const EVIDENCE_ICONS: Record<EvidenceIcon, Icon> = {
  badge: IdentificationBadge,
  door: DoorOpen,
  chat: ChatCircleText,
  money: CurrencyRub,
  report: ClipboardText,
  scale: Scales,
  crane: Crane,
  people: UsersThree,
};
