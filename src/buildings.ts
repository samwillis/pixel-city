export const shortcuts = [
  "Cottage",
  "Café",
  "Apartments",
  "Road",
  "Tree",
  "Park",
] as const;
export const catalog = {
  Homes: ["Cottage", "Apartments", "Cabin", "Townhouse", "Villa", "Barn"],
  Shops: ["Café", "Bakery", "Grocer", "Florist", "Bookshop", "Diner"],
  Business: [
    "Office tower",
    "Bank",
    "Hotel",
    "Studio",
    "Coworking",
    "Headquarters",
  ],
  Industry: [
    "Factory",
    "Workshop",
    "Warehouse",
    "Sawmill",
    "Power plant",
    "Silos",
  ],
  Civic: ["School", "Clinic", "Fire station", "Library", "Museum", "Station"],
  Landmarks: [
    "Lighthouse",
    "Windmill",
    "Clock tower",
    "Castle",
    "Observatory",
    "Pagoda",
  ],
  Terrain: ["Water", "Beach"],
  Nature: ["Tree", "Park", "Pines", "Blossom", "Farm", "Pond"],
  Streets: ["Road", "Bridge", "Canal", "Bus stop", "Market", "Playground"],
} as const;
export const kinds = Object.values(catalog).flat();
export type Kind = (typeof kinds)[number];
export type Tool = Kind | "Erase" | "Move";

export const colors = [
  "#ff4976",
  "#ffad16",
  "#a87aff",
  "#37ce97",
  "#45bbff",
  "#ff7742",
];
export const size = 36;
export type Player = { name: string; color: string };
export type Cell = { x: number; y: number };
export type Tile = Player & Cell & { building: Kind; edit_id: string };
export type Guest = Player &
  Cell & { tool: Tool | null; connection: string; seen: Date; move_id: string };
export type City = { name: string; night: boolean };
export const key = ({ x, y }: Cell) => x + "," + y;

export const brush = (tool: Tool) =>
  ["Road", "Water", "Beach", "Erase"].includes(tool);

export const natureColor = "#348e74";
