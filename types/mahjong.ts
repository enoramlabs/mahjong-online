export type Suit = "man" | "pin" | "sou";
export type Honor = "east" | "south" | "west" | "north" | "white" | "green" | "red";

export interface MahjongTile {
    id: string; // Unique ID for React keys
    suit?: Suit;
    value?: number;
    honor?: Honor;
    isDora?: boolean;
    isRedDora?: boolean; // Aka-dora
}

export interface Player {
    id: string;
    name: string;
    hand: MahjongTile[]; // 13 tiles (14 when drawing)
    discards: MahjongTile[];
    openMelds: Meld[]; // Pon, Chi, Kan
    score: number;
    isDealer: boolean;
    wind: "east" | "south" | "west" | "north";
    isRiichi: boolean;
}

export interface Meld {
    type: "chi" | "pon" | "kan" | "ankan"; // Ankan = closed kan
    tiles: MahjongTile[];
}

export interface GameState {
    players: Player[];
    wall: MahjongTile[]; // Remaining tiles to draw
    doraIndicators: MahjongTile[];
    currentTurn: number; // Index of player whose turn it is
    roundWind: "east" | "south";
    roundNumber: number; // 1-4
    honba: number; // Repeats/bonus
    riichiSticks: number;
    winner?: {
        player: number;
        type: 'ron' | 'tsumo';
        tile: MahjongTile;
    };
}
