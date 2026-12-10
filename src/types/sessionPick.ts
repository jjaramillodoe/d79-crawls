// Shared by the pick API routes, the principal form and the admin tab.

export type SlotType = 'daytime' | 'evening';

/** How a slot got its program: the principal chose it, or it was drawn after the deadline. */
export type PickSource = 'principal' | 'random';

/** What the principal form sees: whether a slot is free, never who holds it. */
export interface PublicSlot {
  _id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM, 24-hour
  type: SlotType;
  taken: boolean;
}

export interface ProgramPick {
  _id: string;
  date: string;
  time: string;
  type: SlotType;
  source: PickSource;
}

export interface PickFormState {
  programName: string;
  /** ISO timestamp, or null while no deadline is set. */
  deadline: string | null;
  /** Past the deadline, or the picks were drawn early: the form takes no more answers. */
  closed: boolean;
  /** This program's slots, once chosen or drawn. */
  picks: ProgramPick[];
  /** Name and email of whoever submitted, if the principal did. */
  submittedBy: { name: string; email: string } | null;
  slots: PublicSlot[];
}

export interface AdminSlot {
  _id: string;
  date: string;
  time: string;
  type: SlotType;
  programName: string | null;
  source: PickSource | null;
  pickedByName: string | null;
  pickedByEmail: string | null;
  pickedAt: string | null;
}

export interface AdminPickState {
  deadline: string | null;
  closed: boolean;
  appliedAt: string | null;
  programs: string[];
  invites: { programName: string; token: string }[];
  slots: AdminSlot[];
}
