export const kinds = [
  "Cottage",
  "Café",
  "Apartments",
  "Road",
  "Tree",
  "Park",
] as const;
export type Kind = (typeof kinds)[number];
export const colors = [
  "#ff4976",
  "#ffad16",
  "#a87aff",
  "#37ce97",
  "#45bbff",
  "#ff7742",
];
export const size = 24;
export type Player = { name: string; color: string };
export type Cell = { x: number; y: number };
export type Tile = Player & Cell & { building: Kind; edit_id: string };
export type Guest = Player &
  Cell & { connection: string; seen: Date; move_id: string };
export type City = { name: string; night: boolean };
export const key = ({ x, y }: Cell) => x + "," + y;
