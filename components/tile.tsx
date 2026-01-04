"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TileFace } from "./tile-faces";

export type TileSuit = "man" | "pin" | "sou"; // Characters, Dots, Bamboo
export type TileHonor = "wind" | "dragon";
export type TileType = TileSuit | TileHonor;

export interface TileProps {
    suit?: TileSuit;
    value?: number; // 1-9
    honor?: "east" | "south" | "west" | "north" | "red" | "green" | "white";
    isFaceUp?: boolean;
    isSelected?: boolean;
    onClick?: () => void;
    className?: string; // For positioning
}

export function Tile({
    suit,
    value,
    honor,
    isFaceUp = true,
    isSelected = false,
    onClick,
    className,
}: TileProps) {
    // Determine content based on props
    const renderContent = () => {
        if (!isFaceUp) return null;
        return <TileFace suit={suit} value={value} honor={honor} />;
    };

    return (
        <motion.div
            whileHover={{ y: -4 }}
            whileTap={{ y: 0 }}
            animate={{
                y: isSelected ? -20 : 0,
                filter: isSelected ? "brightness(1.1)" : "none"
            }}
            onClick={onClick}
            className={cn(
                "relative w-12 h-16 cursor-pointer select-none transition-all",
                "bg-[#eae8e1] rounded-sm shadow-md", // Front face (Bone/Ivory color)
                "flex items-center justify-center border border-[#d6d3cb]",
                // 3D Depth Effect (Bottom border/shadow)
                "border-b-4 border-b-[#b5b2a8] border-r-2 border-r-[#b5b2a8]",
                // If face down (showing back)
                !isFaceUp && "bg-gradient-to-br from-blue-600 to-blue-800 border-b-blue-900 border-r-blue-900",
                className
            )}
        >
            {/* Gloss/Highlight */}
            {isFaceUp && (
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent rounded-sm pointer-events-none" />
            )}

            <div className="z-10 relative">
                {renderContent()}
            </div>
        </motion.div>
    );
}
