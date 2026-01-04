import { GameState, MahjongTile, Player, Suit, Honor } from "@/types/mahjong";

// Helper to generate a full deck of 136 tiles
export function generateDeck(): MahjongTile[] {
    const tiles: MahjongTile[] = [];
    let idCounter = 0;

    const addTile = (tile: Omit<MahjongTile, "id">) => {
        tiles.push({ ...tile, id: `tile-${idCounter++}` });
    };

    // Suits 1-9 x 4
    const suits: Suit[] = ["man", "pin", "sou"];
    suits.forEach((suit) => {
        for (let val = 1; val <= 9; val++) {
            for (let i = 0; i < 4; i++) {
                addTile({ suit, value: val });
            }
        }
    });

    // Honors x 4
    const honors: Honor[] = ["east", "south", "west", "north", "white", "green", "red"];
    honors.forEach((honor) => {
        for (let i = 0; i < 4; i++) {
            addTile({ honor });
        }
    });

    return shuffle(tiles);
}

function shuffle<T>(array: T[]): T[] {
    let currentIndex = array.length, randomIndex;
    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
}

export function initializeGame(): GameState {
    const deck = generateDeck();

    // Deal 13 tiles to 4 players
    const players: Player[] = Array.from({ length: 4 }).map((_, i) => {
        const hand = deck.splice(0, 13);
        // Sort hand
        hand.sort(compareTiles);

        return {
            id: `player-${i}`,
            name: i === 0 ? "You" : `Bot ${i}`,
            hand,
            discards: [],
            openMelds: [],
            score: 25000,
            isDealer: i === 0,
            wind: ["east", "south", "west", "north"][i] as any,
            isRiichi: false
        };
    });

    // Dora
    const doraIndicators = deck.splice(0, 1);

    return {
        players,
        wall: deck,
        doraIndicators,
        currentTurn: 0, // Player 0 starts
        roundWind: "east",
        roundNumber: 1,
        honba: 0,
        riichiSticks: 0
    };
}

// Simple sort comparison
export function compareTiles(a: MahjongTile, b: MahjongTile): number {
    const typeOrder = { man: 0, pin: 1, sou: 2, east: 3, south: 4, west: 5, north: 6, white: 7, green: 8, red: 9 };

    const getOrder = (t: MahjongTile) => {
        if (t.suit) return typeOrder[t.suit] * 10 + (t.value || 0);
        if (t.honor) return typeOrder[t.honor] * 10; // Honors don't have value, just type
        return 0;
    };

    return getOrder(a) - getOrder(b);
}

export function performBotTurn(state: GameState): GameState {
    const newState = JSON.parse(JSON.stringify(state)); // Deep clone for safety
    const playerIndex = newState.currentTurn;
    const player = newState.players[playerIndex];

    // 1. Draw
    if (newState.wall.length > 0) {
        const drawnTile = newState.wall.pop();
        if (drawnTile) {
            player.hand.push(drawnTile);

            // CHECK TSUMO
            if (canTsumo(player.hand)) {
                newState.winner = {
                    player: playerIndex,
                    tile: drawnTile,
                    type: 'tsumo'
                };
                return newState;
            }
        }
    }

    // 2. Discard (Random logic for now)
    if (player.hand.length > 0) {
        const discardIndex = Math.floor(Math.random() * player.hand.length);
        const discardedTile = player.hand.splice(discardIndex, 1)[0];
        player.discards.push(discardedTile);
    }

    // 3. Advance turn
    newState.currentTurn = (playerIndex + 1) % 4;

    return newState;
}

// Check for Generic Action Opportunity
// Check for Generic Action Opportunity
export function checkActionOpportunity(state: GameState, playerIndex: number): { type: 'pon' | 'chi' | 'kan' | 'ron', tile: MahjongTile }[] {
    const turn = state.currentTurn;
    const prevTurn = (turn - 1 + 4) % 4;
    const prevPlayer = state.players[prevTurn];

    if (prevPlayer.discards.length === 0) return [];

    const lastDiscard = prevPlayer.discards[prevPlayer.discards.length - 1];

    // Can *playerIndex* pon/chi/kan?
    if (prevTurn === playerIndex) return []; // Can't call self

    const actions: { type: 'pon' | 'chi' | 'kan' | 'ron', tile: MahjongTile }[] = [];

    // Check Ron
    if (canRon(state.players[playerIndex].hand, lastDiscard)) {
        actions.push({ type: 'ron', tile: lastDiscard });
    }

    // Check Kan (Open)
    if (canKan(state.players[playerIndex].hand, lastDiscard)) {
        actions.push({ type: 'kan', tile: lastDiscard });
    }
    // Check Pon
    if (canPon(state.players[playerIndex].hand, lastDiscard)) {
        actions.push({ type: 'pon', tile: lastDiscard });
    }

    // Check Chi (only if prevPlayer is Left of playerIndex)
    const leftPlayerIndex = (playerIndex + 3) % 4;

    if (prevTurn === leftPlayerIndex) {
        if (canChi(state.players[playerIndex].hand, lastDiscard)) {
            actions.push({ type: 'chi', tile: lastDiscard });
        }
    }

    return actions;
}

export function canPon(hand: MahjongTile[], discard: MahjongTile): boolean {
    const count = hand.filter(t =>
        (t.suit && t.suit === discard.suit && t.value === discard.value) ||
        (t.honor && t.honor === discard.honor)
    ).length;
    return count >= 2;
}

export function performPon(state: GameState, playerIndex: number, discard: MahjongTile): GameState {
    const newState = JSON.parse(JSON.stringify(state));
    const player = newState.players[playerIndex];

    // Remove 2 matches from hand
    let matchesFound = 0;
    player.hand = player.hand.filter((t: MahjongTile) => {
        const isMatch = (t.suit && t.suit === discard.suit && t.value === discard.value) ||
            (t.honor && t.honor === discard.honor);
        if (isMatch && matchesFound < 2) {
            matchesFound++;
            return false;
        }
        return true;
    });

    // Add Meld (Pon)
    player.openMelds.push({
        type: "pon",
        tiles: [discard, discard, discard],
        target: state.currentTurn // Actually target should be previous, but simplistic here
    });

    // Set turn to this player
    newState.currentTurn = playerIndex;
    return newState;
}

export function canKan(hand: MahjongTile[], discard: MahjongTile): boolean {
    const count = hand.filter(t =>
        (t.suit && t.suit === discard.suit && t.value === discard.value) ||
        (t.honor && t.honor === discard.honor)
    ).length;
    return count >= 3;
}

export function canChi(hand: MahjongTile[], discard: MahjongTile): boolean {
    if (!discard.suit || !discard.value) return false;
    const s = discard.suit;
    const v = discard.value;

    const has = (val: number) => hand.some(t => t.suit === s && t.value === val);

    if (has(v - 2) && has(v - 1)) return true;
    if (has(v - 1) && has(v + 1)) return true;
    if (has(v + 1) && has(v + 2)) return true;

    return false;
}

export function performKan(state: GameState, playerIndex: number, discard: MahjongTile): GameState {
    const newState = JSON.parse(JSON.stringify(state));
    const player = newState.players[playerIndex];

    let matchesFound = 0;
    player.hand = player.hand.filter((t: MahjongTile) => {
        const isMatch = (t.suit && t.suit === discard.suit && t.value === discard.value) ||
            (t.honor && t.honor === discard.honor);
        if (isMatch && matchesFound < 3) {
            matchesFound++;
            return false;
        }
        return true;
    });

    player.openMelds.push({
        type: "kan",
        tiles: [discard, discard, discard, discard],
        target: state.currentTurn
    });

    if (newState.wall.length > 0) {
        const rinshan = newState.wall.pop();
        if (rinshan) player.hand.push(rinshan);
    }

    newState.currentTurn = playerIndex;
    return newState;
}

export function performChi(state: GameState, playerIndex: number, discard: MahjongTile): GameState {
    const newState = JSON.parse(JSON.stringify(state));
    const player = newState.players[playerIndex];
    if (!discard.value) return newState;
    const v = discard.value;
    const s = discard.suit;

    let removeVals: number[] = [];
    const has = (val: number) => player.hand.find((t: MahjongTile) => t.suit === s && t.value === val);

    if (has(v - 2) && has(v - 1)) removeVals = [v - 2, v - 1];
    else if (has(v - 1) && has(v + 1)) removeVals = [v - 1, v + 1];
    else if (has(v + 1) && has(v + 2)) removeVals = [v + 1, v + 2];

    removeVals.forEach(val => {
        const idx = player.hand.findIndex((t: MahjongTile) => t.suit === s && t.value === val);
        if (idx !== -1) player.hand.splice(idx, 1);
    });

    const chiTiles = [discard, ...removeVals.map(val => ({ ...discard, value: val, id: `ghost-${val}` }))];
    chiTiles.sort((a, b) => (a.value || 0) - (b.value || 0));

    player.openMelds.push({
        type: "chi",
        tiles: chiTiles,
        target: state.currentTurn
    });

    newState.currentTurn = playerIndex;
    return newState;
}

// Winning Logic
// Simplified: Checks for standard format (4 sets + 1 pair)
// Does NOT check for Yaku (this is valid shape only)
export function checkWin(hand: MahjongTile[]): boolean {
    const tiles = [...hand].sort(compareTiles);

    // Recursive checker
    const solve = (remaining: MahjongTile[], pairFound: boolean): boolean => {
        if (remaining.length === 0) return true;

        // Try to form a pair if not yet found
        if (!pairFound && remaining.length >= 2) {
            if (compareTiles(remaining[0], remaining[1]) === 0) {
                if (solve(remaining.slice(2), true)) return true;
            }
        }

        // Try to form a set (Triplet or Sequence)
        // 1. Triplet
        if (remaining.length >= 3) {
            if (compareTiles(remaining[0], remaining[1]) === 0 && compareTiles(remaining[0], remaining[2]) === 0) {
                if (solve(remaining.slice(3), pairFound)) return true;
            }
        }

        // 2. Sequence (only for numbered suits)
        if (remaining.length >= 3 && remaining[0].suit && remaining[0].value) {
            const first = remaining[0];
            const secondIdx = remaining.findIndex(t => t.suit === first.suit && t.value === (first.value! + 1));
            const thirdIdx = remaining.findIndex(t => t.suit === first.suit && t.value === (first.value! + 2));

            if (secondIdx !== -1 && thirdIdx !== -1) {
                const nextTiles = [...remaining];
                nextTiles.splice(thirdIdx, 1);
                nextTiles.splice(secondIdx, 1);
                nextTiles.shift();
                if (solve(nextTiles, pairFound)) return true;
            }
        }

        return false;
    };

    // Standard hand must be 14 tiles (including the drawn/winning tile)
    // If open melds exist, the hand size is smaller, that's fine.
    // We only validate the CLOSED portion here? 
    // Yes, usually we call checkWin on specific remaining tiles. 
    // BUT for standard shape: (Sets * 3) + Pair = Length
    if (tiles.length % 3 !== 2) return false;

    // 1. Check Seven Pairs (Chiitoitsu)
    // Must be closed (no open melds implies tiles.length === 14)
    if (tiles.length === 14) {
        let isSevenPairs = true;
        // Check 7 pairs: sorted tiles should be [a,a, b,b, c,c...]
        for (let i = 0; i < 14; i += 2) {
            if (compareTiles(tiles[i], tiles[i + 1]) !== 0) {
                isSevenPairs = false;
                break;
            }
            // Ensure pairs are distinct? (Standard chiitoitsu usually requires distinct, but some variants allow 4 identical)
            // Standard: 7 distinct pairs.
            if (i > 0 && compareTiles(tiles[i], tiles[i - 1]) === 0) {
                // Found aAAA / aaaa.
                // This technically isn't 7 distinct pairs.
                // But strictly speaking for shape check we can be lenient or strict.
                // Let's stick to simple pairs check for now (allow 4 identical as 2 pairs)
            }
        }
        if (isSevenPairs) return true;

        // 2. Check Kokushi Musou (13 Orphans)
        // 1,9 of each suit + 7 honors. Total 13 unique + 1 matching one of them.
        const terminalsAndHonors = tiles.filter(t =>
            (t.honor) ||
            (t.value === 1) ||
            (t.value === 9)
        );
        // Must be all terminals/honors
        if (terminalsAndHonors.length === 14) {
            // Check if we have one of each type (13 types)
            const uniqueHashes = new Set(tiles.map(t => t.suit ? `${t.suit}-${t.value}` : t.honor));
            if (uniqueHashes.size === 13) return true;
        }
    }

    return solve(tiles, false);
}

export function canRon(hand: MahjongTile[], discard: MahjongTile): boolean {
    // Add discard to hand and check shape
    return checkWin([...hand, discard]);
}

export function canTsumo(hand: MahjongTile[]): boolean {
    return checkWin(hand);
}

export function performRon(state: GameState, winnerIndex: number, discard: MahjongTile): GameState {
    const newState = JSON.parse(JSON.stringify(state));
    // For demo, just marking a win flag or console log
    // In real app, we'd have a 'winner' state.
    // Let's add 'winner' to GameState type later?
    // For now, we'll just expose it via a meld or log?
    console.log("RON by Player " + winnerIndex);
    newState.winner = { player: winnerIndex, type: 'ron', tile: discard };
    return newState;
}

export function performTsumo(state: GameState, winnerIndex: number): GameState {
    const newState = JSON.parse(JSON.stringify(state));
    const winningTile = newState.players[winnerIndex].hand[newState.players[winnerIndex].hand.length - 1];
    console.log("TSUMO by Player " + winnerIndex);
    newState.winner = { player: winnerIndex, type: 'tsumo', tile: winningTile };
    return newState;
}
