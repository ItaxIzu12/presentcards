export type Rotation = "fixed" | "luxury" | "all" | "luxury2" | "all2";
export type Person = {
  rotation?: Rotation;
  occurrenceYear?: number;
  id?: number;
  name: string;
  day: number;
  month: number;
  zone: string;
  theme: string;
  headline?: string;
  message: string;
  start?: string;
  expires?: string;
  link?: string;
};
export type State = {
  csrf: string;
  user: string;
  isAdmin: boolean;
  canViewStats: boolean;
  key: string;
  people: Person[];
  publicCardOrigin?: string;
};
