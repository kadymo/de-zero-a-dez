export interface TierRow {
    id: string;
    label: string;
    color: string;
    items: string[];
}

export interface TierColorOption {
    name: string;
    hex: string;
    textColor: string;
}

export const TIER_COLORS: TierColorOption[] = [
    { name: "Coral", hex: "#FF7F7F", textColor: "#23201C" },
    { name: "Tangerina", hex: "#FFBF7F", textColor: "#23201C" },
    { name: "Dourado", hex: "#FFDF7F", textColor: "#23201C" },
    { name: "Lima", hex: "#BFFF7F", textColor: "#23201C" },
    { name: "Céu", hex: "#7FBFFF", textColor: "#23201C" },
    { name: "Vermelho", hex: "#EF4444", textColor: "#FAF8F5" },
    { name: "Laranja", hex: "#F97316", textColor: "#23201C" },
    { name: "Amarelo", hex: "#EAB308", textColor: "#23201C" },
    { name: "Esmeralda", hex: "#34D399", textColor: "#23201C" },
    { name: "Turquesa", hex: "#2DD4BF", textColor: "#23201C" },
    { name: "Azul Royal", hex: "#3B82F6", textColor: "#FAF8F5" },
    { name: "Índigo", hex: "#818CF8", textColor: "#23201C" },
    { name: "Roxo", hex: "#C084FC", textColor: "#23201C" },
    { name: "Rosa", hex: "#F472B6", textColor: "#23201C" },
    { name: "Pedra", hex: "#A8A29E", textColor: "#23201C" },
    { name: "Carvão", hex: "#443E36", textColor: "#FAF8F5" }
];

export const createDefaultTierRows = (): TierRow[] => [
    { id: "tier-s", label: "S", color: "#FF7F7F", items: [] },
    { id: "tier-a", label: "A", color: "#FFBF7F", items: [] },
    { id: "tier-b", label: "B", color: "#FFDF7F", items: [] },
    { id: "tier-c", label: "C", color: "#BFFF7F", items: [] },
    { id: "tier-d", label: "D", color: "#7FBFFF", items: [] }
];

export const getTierTextColor = (hex: string): string => {
    const preset = TIER_COLORS.find((c) => c.hex.toLowerCase() === (hex || "").toLowerCase());
    if (preset) return preset.textColor;

    const clean = (hex || "").replace("#", "");
    if (clean.length === 6) {
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance > 0.55 ? "#23201C" : "#FAF8F5";
    }
    return "#23201C";
};

export const getTierLabelSizeClass = (
    label: string,
    variant: "board" | "export" | "preview" = "board"
): string => {
    const length = (label || "").trim().length;

    if (variant === "export") {
        if (length <= 2) return "text-xl";
        if (length <= 10) return "text-sm";
        return "text-xs";
    }

    if (variant === "preview") {
        if (length <= 2) return "text-lg";
        if (length <= 10) return "text-sm";
        return "text-xs";
    }

    if (length <= 2) return "text-base sm:text-lg md:text-xl";
    if (length <= 10) return "text-xs sm:text-[13px] md:text-sm";
    return "text-[11px] sm:text-xs";
};

export const normalizeTierRows = (raw: unknown): TierRow[] => {
    if (!Array.isArray(raw) || raw.length === 0) {
        return createDefaultTierRows();
    }

    const validRows = raw
        .filter((row): row is Record<string, any> => Boolean(row && typeof row === "object"))
        .map((row, index) => ({
            id: typeof row.id === "string" && row.id.trim() ? row.id : `tier-${index}-${Date.now()}`,
            label: typeof row.label === "string" && row.label.trim() ? row.label : String(index + 1),
            color: typeof row.color === "string" && row.color.trim() ? row.color : TIER_COLORS[index % TIER_COLORS.length].hex,
            items: Array.isArray(row.items)
                ? row.items.filter((item: unknown): item is string => typeof item === "string" && item !== "/transparent.png")
                : []
        }));

    return validRows.length > 0 ? validRows : createDefaultTierRows();
};
