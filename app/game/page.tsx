"use client";

import { useEffect, useState } from "react";
import { Tile } from "@/components/tile";
import { initializeGame, compareTiles, performBotTurn, checkActionOpportunity, performPon, performChi, performKan, canTsumo, performRon, performTsumo } from "@/lib/game";
import { GameState, MahjongTile } from "@/types/mahjong";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";


export default function GamePage() {
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
    const [actionOpportunities, setActionOpportunities] = useState<{ type: 'pon' | 'chi' | 'kan' | 'ron' | 'tsumo', tile: MahjongTile }[]>([]);

    useEffect(() => {
        // Initialize game on mount
        const state = initializeGame();
        setGameState(state);
    }, []);

    // Bot Loop
    useEffect(() => {
        if (!gameState) return;
        if (actionOpportunities.length > 0) return; // Pause if user has options

        if (gameState.currentTurn !== 0) {
            const timer = setTimeout(() => {
                const newState = performBotTurn(gameState);

                // Check if user (Player 0) can Pon/Chi/Kan the new discard
                const potentialActions = checkActionOpportunity(newState, 0);

                if (potentialActions.length > 0) {
                    setActionOpportunities(potentialActions);
                    setGameState(newState);
                } else {
                    setGameState(newState);
                }
            }, 1000);

            return () => clearTimeout(timer);
        }
    }, [gameState, actionOpportunities]);

    const handleAction = (action: { type: 'pon' | 'chi' | 'kan' | 'ron' | 'tsumo', tile: MahjongTile }) => {
        if (!gameState) return;

        let newState = gameState;
        if (action.type === 'pon') {
            newState = performPon(gameState, 0, action.tile);
        } else if (action.type === 'chi') {
            newState = performChi(gameState, 0, action.tile);
        } else if (action.type === 'kan') {
            newState = performKan(gameState, 0, action.tile);
        } else if (action.type === 'ron') {
            newState = performRon(gameState, 0, action.tile);
        } else if (action.type === 'tsumo') {
            newState = performTsumo(gameState, 0);
        }

        setGameState(newState);
        setActionOpportunities([]);
    };

    const handleSkip = () => {
        setActionOpportunities([]);
    };

    if (!gameState) return <div className="text-white">Loading...</div>;

    const player = gameState.players[0]; // You are player 0

    // Helper to calculate effective hand size (including melds)
    // Basic: hand.length + (openMelds.length * 3)
    // 13 tiles (or equiv) -> Needs Draw (13 % 3 === 1)
    // 14 tiles (or equiv) -> Needs Discard (14 % 3 === 2)
    const effectiveHandSize = player.hand.length + (player.openMelds.length * 3);
    const canDraw = gameState.currentTurn === 0 && effectiveHandSize % 3 === 1;
    const canDiscard = gameState.currentTurn === 0 && effectiveHandSize % 3 === 2;

    const handleTileClick = (tile: MahjongTile) => {
        if (gameState.currentTurn !== 0) return;
        setSelectedTileId(selectedTileId === tile.id ? null : tile.id);
    };

    const discardTile = () => {
        if (!selectedTileId) return;
        // Simple discard logic for demo
        const newHand = player.hand.filter(t => t.id !== selectedTileId);
        const discardedTile = player.hand.find(t => t.id === selectedTileId);

        if (discardedTile) {
            setGameState(prev => {
                if (!prev) return null;
                const newPlayers = [...prev.players];
                newPlayers[0] = { ...player, hand: newHand, discards: [...player.discards, discardedTile] };

                // Advance turn to 1
                return { ...prev, players: newPlayers, currentTurn: 1 };
            });
            setSelectedTileId(null);
        }
    };

    const drawTile = () => {
        setGameState(prev => {
            if (!prev) return null;
            const deck = [...prev.wall];
            const newTile = deck.pop();
            if (!newTile) return prev;
            const newPlayers = [...prev.players];
            // Add to hand
            const newHand = [...player.hand, newTile];
            newPlayers[0] = { ...player, hand: newHand };

            // Check Tsumo
            const tempState = { ...prev, wall: deck, players: newPlayers };
            if (canTsumo(newHand)) {
                // We should probably just set a state flag? 
                // For now, let's reuse 'actionOpportunity' but maybe create a new 'tsumoOpportunity' state?
                // Actually, let's just create a special action type for self-turn Actions
                setActionOpportunities([{ type: 'tsumo', tile: newTile }]);
            }

            return tempState;
        });
    }

    return (
        <div className="min-h-screen bg-[#1a3c2f] flex flex-col relative overflow-hidden">
            {/* Felt Texture Overlay */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIi8+CjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiMwMDAiLz4KPC9zdmc+')" }}></div>

            {/* Main Board Area */}
            <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full max-w-7xl mx-auto p-4">

                {/* Turn Indicator */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0">
                    <div className={`w-32 h-32 border-4 rounded-full flex items-center justify-center transition-all duration-500
                        ${gameState.currentTurn === 0 ? "border-[#d4af37] rotate-0" :
                            gameState.currentTurn === 1 ? "border-white/20 -rotate-90" :
                                gameState.currentTurn === 2 ? "border-white/20 rotate-180" : "border-white/20 rotate-90"}`}
                    >
                        <div className="w-2 h-2 bg-[#d4af37] transform -translate-y-14" />
                    </div>
                </div>

                {/* Opponent Top (Player 2) */}
                <div className={`absolute top-8 flex gap-1 transform rotate-180 transition-opacity ${gameState.currentTurn === 2 ? "opacity-100" : "opacity-60"}`}>
                    {Array.from({ length: 13 }).map((_, i) => (
                        <Tile key={i} isFaceUp={false} className="w-8 h-12" />
                    ))}
                    {/* Discards Top */}
                    <div className="absolute bottom-16 left-1/2 -translate-x-1/2 flex flex-wrap-reverse w-64 justify-center gap-1">
                        {gameState.players[2].discards.map((tile, i) => (
                            <Tile key={tile.id} {...tile} isFaceUp={true} className="w-6 h-9" />
                        ))}
                    </div>
                </div>

                {/* Opponent Left (Player 3) */}
                <div className={`absolute left-8 top-1/2 -translate-y-1/2 flex flex-col gap-[-4px] transition-opacity ${gameState.currentTurn === 3 ? "opacity-100" : "opacity-60"}`}>
                    {Array.from({ length: 13 }).map((_, i) => (
                        <div key={i} className="relative w-12 h-8">
                            <Tile isFaceUp={false} className="w-8 h-12 transform -rotate-90 origin-center absolute top-[-8px] left-[-6px]" />
                        </div>
                    ))}
                    {/* Discards Left */}
                    <div className="absolute left-16 top-1/2 -translate-y-1/2 -rotate-90 origin-top-left flex flex-wrap w-64 gap-1">
                        {gameState.players[3].discards.map((tile, i) => (
                            <Tile key={tile.id} {...tile} isFaceUp={true} className="w-6 h-9" />
                        ))}
                    </div>
                </div>

                {/* Opponent Right (Player 1) */}
                <div className={`absolute right-8 top-1/2 -translate-y-1/2 flex flex-col gap-[-4px] transition-opacity ${gameState.currentTurn === 1 ? "opacity-100" : "opacity-60"}`}>
                    {Array.from({ length: 13 }).map((_, i) => (
                        <div key={i} className="relative w-12 h-8">
                            <Tile isFaceUp={false} className="w-8 h-12 transform rotate-90 origin-center absolute top-[-8px] right-[-6px]" />
                        </div>
                    ))}
                    {/* Discards Right */}
                    <div className="absolute right-16 top-1/2 -translate-y-1/2 rotate-90 origin-top-right flex flex-wrap w-64 gap-1">
                        {gameState.players[1].discards.map((tile, i) => (
                            <Tile key={tile.id} {...tile} isFaceUp={true} className="w-6 h-9" />
                        ))}
                    </div>
                </div>

                {/* Center: Info */}
                <div className="w-48 h-48 bg-black/40 rounded-xl border border-white/10 flex flex-col items-center justify-center p-4 backdrop-blur-md shadow-2xl z-10">
                    <div className="text-[#d4af37] font-bold text-xl mb-1">
                        {gameState.roundWind.toUpperCase()} {gameState.roundNumber}
                    </div>
                    <div className="text-white/60 text-xs mb-4">
                        Remaining: {gameState.wall.length}
                    </div>

                    {/* Dora Indicators */}
                    <div className="flex gap-1 bg-black/20 p-1.5 rounded-lg border border-white/5">
                        {gameState.doraIndicators.map(tile => (
                            <Tile key={tile.id} {...tile} isFaceUp={true} className="w-8 h-11" />
                        ))}
                        <Tile isFaceUp={false} className="w-8 h-11 opacity-50" />
                    </div>
                </div>

                {/* Your Discards */}
                {player.discards.length > 0 && (
                    <div className="absolute bottom-40 flex flex-wrap max-w-lg gap-1 justify-center">
                        {player.discards.map((tile, i) => (
                            <Tile key={tile.id} {...tile} isFaceUp={true} className="w-8 h-12 opacity-90 shadow-md" />
                        ))}
                    </div>
                )}

            </div>

            {/* Your Hand (Player 0) */}
            <div className={`relative z-20 w-full bg-gradient-to-t from-black/90 to-transparent pb-8 pt-12 px-4 flex flex-col items-center justify-end min-h-[200px] transition-all ${gameState.currentTurn === 0 ? "opacity-100" : "opacity-70"}`}>

                <div className="flex items-end gap-1 mb-6 select-none perspective-[1000px]">
                    <AnimatePresence>
                        {player.hand.map((tile, index) => (
                            <motion.div
                                key={tile.id}
                                layout
                                initial={{ y: 50, opacity: 0 }}
                                animate={{
                                    y: 0,
                                    opacity: 1,
                                    marginRight: (index === player.hand.length - 1 && tile.id.includes(player.hand[player.hand.length - 1].id)) ? 0 : 0 // Fix logic for spacing drawn tile later
                                }}
                                exit={{ y: 50, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            >
                                <Tile
                                    {...tile}
                                    isSelected={selectedTileId === tile.id}
                                    isFaceUp={true}
                                    onClick={() => handleTileClick(tile)}
                                    // Add gap if it's the 14th tile (approximate logic for demo)
                                    className={cn(index === player.hand.length - 1 && player.hand.length % 3 === 2 ? "ml-4" : "")}
                                />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                <div className="h-12 flex gap-4 relative">
                    {/* Pon / Chi / Kan Popups */}
                    {/* Action Popups (Pon/Chi/Kan/Ron) */}
                    <AnimatePresence>
                        {actionOpportunities.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, y: 20 }}
                                className="absolute -top-20 left-1/2 -translate-x-1/2 flex gap-4"
                            >
                                {actionOpportunities.map((action, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => handleAction(action)}
                                        className="px-6 py-2 bg-yellow-500 text-black font-black text-xl rounded-full shadow-[0_0_20px_rgba(234,179,8,0.5)] hover:bg-yellow-400 hover:scale-105 transition border-2 border-yellow-200 uppercase"
                                    >
                                        {action.type}!
                                    </button>
                                ))}
                                <button
                                    onClick={handleSkip}
                                    className="px-4 py-2 bg-black/50 text-white/80 font-bold rounded-full hover:bg-black/70 transition border border-white/20"
                                >
                                    Skip
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <button
                        onClick={discardTile}
                        disabled={!selectedTileId || !canDiscard}
                        className="px-8 py-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white font-bold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:from-red-500 hover:to-red-600 transition shadow-lg shadow-red-900/30"
                    >
                        Discard
                    </button>
                    <button
                        onClick={drawTile}
                        disabled={!canDraw}
                        className="px-8 py-2.5 bg-zinc-800 text-zinc-200 border border-white/10 font-bold rounded-lg disabled:opacity-50 hover:bg-zinc-700 transition"
                    >
                        Draw
                    </button>
                    <button
                        onClick={() => {
                            // Sort Hand
                            setGameState(prev => {
                                if (!prev) return null;
                                const newPlayers = [...prev.players];
                                // Keep drawn tile separate if possible? For now full sort
                                newPlayers[0].hand.sort(compareTiles);
                                return { ...prev, players: newPlayers };
                            })
                        }}
                        className="px-8 py-2.5 bg-zinc-800 text-zinc-200 border border-white/10 font-bold rounded-lg hover:bg-zinc-700 transition"
                    >
                        Sort
                    </button>
                </div>

                {/* DEBUG TOOLS */}
                <div className="absolute top-4 right-4 flex flex-col gap-2 z-50">
                    <button
                        onClick={() => {
                            setGameState(prev => {
                                if (!prev) return null;
                                const newPlayers = [...prev.players];
                                // Set hand to Tenpai: 111m, 234m, 567m, 888m, waiting on East (east)
                                const tenpaiHand: MahjongTile[] = [
                                    { suit: "man", value: 1, id: "d1" }, { suit: "man", value: 1, id: "d2" }, { suit: "man", value: 1, id: "d3" },
                                    { suit: "man", value: 2, id: "d4" }, { suit: "man", value: 3, id: "d5" }, { suit: "man", value: 4, id: "d6" },
                                    { suit: "man", value: 5, id: "d7" }, { suit: "man", value: 6, id: "d8" }, { suit: "man", value: 7, id: "d9" },
                                    { suit: "man", value: 8, id: "d10" }, { suit: "man", value: 8, id: "d11" }, { suit: "man", value: 8, id: "d12" },
                                    { honor: "east", id: "d13" }
                                ];

                                // Rig the wall: Ensure the next drawn tile (last in array) is the winning tile (East)
                                const newWall = [...prev.wall];
                                newWall.push({ honor: "east", id: "d-win" }); // Push to end (popped first)

                                newPlayers[0] = { ...newPlayers[0], hand: tenpaiHand, discards: [], openMelds: [] };
                                return { ...prev, players: newPlayers, wall: newWall, currentTurn: 0 };
                            });
                        }}
                        className="px-3 py-1 bg-purple-600/50 text-white/50 text-xs hover:bg-purple-600 hover:text-white transition rounded"
                    >
                        ⚡ Test Hand (Rigged Draw)
                    </button>
                    <button
                        onClick={() => {
                            setGameState(prev => {
                                if (!prev) return null;
                                const newPlayers = [...prev.players];
                                // Set Player 0 to Tenpai: Waiting for East
                                const tenpaiHand: MahjongTile[] = [
                                    { suit: "man", value: 1, id: "d1" }, { suit: "man", value: 1, id: "d2" }, { suit: "man", value: 1, id: "d3" },
                                    { suit: "man", value: 2, id: "d4" }, { suit: "man", value: 3, id: "d5" }, { suit: "man", value: 4, id: "d6" },
                                    { suit: "man", value: 5, id: "d7" }, { suit: "man", value: 6, id: "d8" }, { suit: "man", value: 7, id: "d9" },
                                    { suit: "man", value: 8, id: "d10" }, { suit: "man", value: 8, id: "d11" }, { suit: "man", value: 8, id: "d12" },
                                    { honor: "east", id: "d13" }
                                ];
                                newPlayers[0] = { ...newPlayers[0], hand: tenpaiHand, discards: [], openMelds: [] };

                                // Rig Player 1 (Right) to discard East
                                // Give them a hand full of Easts to guarantee discard
                                const eastHand = Array.from({ length: 13 }).map((_, i) => ({ honor: "east", id: `bot-e-${i}` } as MahjongTile));
                                newPlayers[1] = { ...newPlayers[1], hand: eastHand, discards: [], openMelds: [] };

                                // Set turn to Player 1 so they discard immediately
                                return { ...prev, players: newPlayers, currentTurn: 1 };
                            });
                        }}
                        className="px-3 py-1 bg-red-600/50 text-white/50 text-xs hover:bg-red-600 hover:text-white transition rounded"
                    >
                        ⚡ Test Ron (Rigged Discard)
                    </button>
                </div>
            </div>
            {/* WINNER OVERLAY */}
            <AnimatePresence>
                {gameState.winner && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
                    >
                        <div className="bg-gradient-to-b from-yellow-600 to-yellow-800 p-1 rounded-2xl shadow-2xl">
                            <div className="bg-[#1a3c2f] rounded-xl p-8 flex flex-col items-center border border-white/10">
                                <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 mb-8 filter drop-shadow-lg">
                                    {gameState.winner.type === 'tsumo' ? "TSUMO!" : "RON!"}
                                </h2>

                                <div className="text-2xl text-white/90 font-bold mb-4">
                                    {gameState.players[gameState.winner.player].name} Wins!
                                </div>

                                {/* Winning Hand Display */}
                                <div className="flex gap-2 mb-8 bg-black/40 p-4 rounded-xl border border-white/5">
                                    {gameState.players[gameState.winner.player].hand.map((tile, i) => (
                                        <Tile key={tile.id} {...tile} isFaceUp={true} className="w-10 h-14" />
                                    ))}
                                    {gameState.winner.tile && (
                                        <div className="ml-4 pl-4 border-l border-white/20">
                                            <Tile {...gameState.winner.tile} isFaceUp={true} className="w-10 h-14" />
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => window.location.reload()}
                                    className="px-8 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-lg transition shadow-lg"
                                >
                                    Play Again
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
