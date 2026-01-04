"use client";

import { TileSuit, TileType } from "./tile";

export function TileFace({ suit, value, honor }: { suit?: TileSuit; value?: number; honor?: string }) {
    // Helper number mapping
    const getHelperText = () => {
        if (value) return value.toString();
        if (honor) return honor[0].toUpperCase();
        return "";
    };

    const helper = (
        <div className="absolute top-0.5 left-1 text-[10px] font-bold text-black/40 leading-none select-none">
            {getHelperText()}
        </div>
    );

    const content = () => {
        if (suit === "pin") {
            return <PinFace value={value || 1} />;
        }
        if (suit === "sou") {
            return <SouFace value={value || 1} />;
        }
        if (suit === "man") {
            return <ManFace value={value || 1} />;
        }
        if (honor) {
            return <HonorFace type={honor} />;
        }
        return null;
    };

    return (
        <div className="relative w-full h-full">
            {helper}
            <div className="w-full h-full p-0.5">
                {content()}
            </div>
        </div>
    );
}

function PinFace({ value }: { value: number }) {
    // Positions for dots based on standard mahjong layouts
    const dots = [];

    const circle = (cx: number, cy: number, color: string, key: string) => (
        <circle key={key} cx={cx} cy={cy} r={value === 1 ? 35 : 12} fill={color} />
    );

    const colors = {
        red: "#d91e18",
        blue: "#1e3799",
        green: "#218c74"
    };

    // 1 Pin (Big Red/Green/Blue spiral ideally, simplified to big red circle with inner detail)
    if (value === 1) {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-2">
                <circle cx="50" cy="65" r="40" fill={colors.red} />
                <circle cx="50" cy="65" r="20" fill="#fff" opacity="0.2" />
                <path d="M50 35 L58 55 L75 65 L58 75 L50 95 L42 75 L25 65 L42 55 Z" fill="#fff" />
            </svg>
        );
    } else if (value === 2) {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-2">
                {circle(50, 35, colors.blue, "t")}
                {circle(50, 95, colors.blue, "b")}
            </svg>
        );
    } else if (value === 3) {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-2">
                {circle(25, 30, colors.blue, "tl")}
                {circle(50, 65, colors.red, "c")}
                {circle(75, 100, colors.blue, "br")}
            </svg>
        );
    }
    else if (value === 4) {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-2">
                {circle(25, 30, colors.blue, "tl")}
                {circle(75, 30, colors.green, "tr")}
                {circle(25, 100, colors.green, "bl")}
                {circle(75, 100, colors.blue, "br")}
            </svg>
        );
    }
    else if (value === 5) {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-2">
                {circle(25, 30, colors.blue, "tl")}
                {circle(75, 30, colors.green, "tr")}
                {circle(50, 65, colors.red, "c")}
                {circle(25, 100, colors.green, "bl")}
                {circle(75, 100, colors.blue, "br")}
            </svg>
        );
    }
    // Simplified logic for others: Pattern generation
    return (
        <div className="w-full h-full flex flex-wrap justify-center content-center p-1">
            {Array.from({ length: value }).map((_, i) => (
                <div key={i} className="w-4 h-4 rounded-full bg-blue-700 m-[2px]" />
            ))}
        </div>
    );
}

function SouFace({ value }: { value: number }) {
    if (value === 1) {
        // Birds! Using a generic peacock path shape or complex shape
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-1">
                <path d="M50 30 Q70 30 80 50 Q70 100 50 110 Q30 100 20 50 Q30 30 50 30" fill="#218c74" />
                <circle cx="50" cy="45" r="5" fill="#d91e18" />
            </svg>
        );
    }
    // Simple sticks for 2-9
    return (
        <div className="w-full h-full flex flex-col justify-center items-center gap-1 p-2">
            <div className="text-green-700 font-bold text-2xl">{value}</div>
            <div className="w-1 h-8 bg-green-700" />
        </div>
    );
}

function ManFace({ value }: { value: number }) {
    const kanji = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
    return (
        <div className="flex flex-col items-center justify-center h-full w-full scale-90">
            <span className="text-2xl font-serif text-red-600 font-bold leading-none">{kanji[value - 1] || value}</span>
            <span className="text-lg font-serif text-red-600 font-bold leading-none mt-1">萬</span>
        </div>
    );
}

function HonorFace({ type }: { type: string }) {
    const map: Record<string, string> = {
        east: "東",
        south: "南",
        west: "西",
        north: "北",
        white: "⬜", // Haku
        green: "發",
        red: "中"
    };

    const color = type === 'white' ? 'text-gray-400' : type === 'green' ? 'text-green-700' : type === 'red' ? 'text-red-600' : 'text-black';

    // Haku usually blank or rectangle
    if (type === 'white') {
        return (
            <svg viewBox="0 0 100 130" className="w-full h-full p-3">
                <rect x="10" y="10" width="80" height="110" rx="2" stroke="#2c3a47" strokeWidth="2" fill="none" />
            </svg>
        );
    }

    return (
        <div className={`text-4xl font-black font-serif ${color}`}>
            {map[type] || type[0].toUpperCase()}
        </div>
    );
}
