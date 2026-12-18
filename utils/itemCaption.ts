export interface CaptionTheme {
    id: string;
    name: string;
    /** Subtle harmonious gradient stops (left -> middle -> right) */
    stops: [string, string, string];
    /** Soft tonal radial glow blended over the gradient */
    glow: string;
    /** CSS preview gradient for swatch UI */
    previewCss: string;
}

export interface ItemCaptionData {
    text: string;
    themeId: string;
}

export interface StoredItemMetadata {
    originalUrl: string;
    captionText: string;
    themeId: string;
}

export type ItemMetadataMap = Record<string, StoredItemMetadata>;

export const CAPTION_FONT_NAME = "Special Gothic Condensed One";
export const CAPTION_FONT_STACK = `"${CAPTION_FONT_NAME}", "Arial Narrow", "Impact", sans-serif`;

export const CAPTION_THEMES: CaptionTheme[] = [
    {
        id: "purple-cinema",
        name: "Roxo Cinema",
        stops: ["#2d0923", "#6d0b73", "#1d0614"],
        glow: "rgba(186, 28, 196, 0.42)",
        previewCss: "linear-gradient(125deg, #2d0923 0%, #86118e 48%, #1d0614 100%)"
    },
    {
        id: "green-brasil",
        name: "Verde Brasil",
        stops: ["#4d7b0e", "#1a5b58", "#23784a"],
        glow: "rgba(62, 138, 92, 0.35)",
        previewCss: "linear-gradient(125deg, #4d7b0e 0%, #1a5b58 52%, #23784a 100%)"
    },
    {
        id: "ocean-blue",
        name: "Azul Oceano",
        stops: ["#0d254a", "#18538a", "#0e3159"],
        glow: "rgba(56, 132, 204, 0.36)",
        previewCss: "linear-gradient(125deg, #0d254a 0%, #1d609e 50%, #0e3159 100%)"
    },
    {
        id: "ruby-red",
        name: "Vermelho Rubi",
        stops: ["#450c16", "#8c1d2d", "#330811"],
        glow: "rgba(191, 44, 66, 0.38)",
        previewCss: "linear-gradient(125deg, #450c16 0%, #992133 50%, #330811 100%)"
    },
    {
        id: "amber-gold",
        name: "Dourado Âmbar",
        stops: ["#5c3807", "#9e660c", "#472a05"],
        glow: "rgba(217, 152, 24, 0.34)",
        previewCss: "linear-gradient(125deg, #5c3807 0%, #b07310 50%, #472a05 100%)"
    },
    {
        id: "sunset-orange",
        name: "Laranja Fogo",
        stops: ["#5e1f09", "#ad4113", "#471607"],
        glow: "rgba(222, 95, 35, 0.36)",
        previewCss: "linear-gradient(125deg, #5e1f09 0%, #bd4917 50%, #471607 100%)"
    },
    {
        id: "velvet-rose",
        name: "Rosa Veludo",
        stops: ["#4a0f2d", "#962259", "#360a21"],
        glow: "rgba(204, 53, 126, 0.38)",
        previewCss: "linear-gradient(125deg, #4a0f2d 0%, #a62663 50%, #360a21 100%)"
    },
    {
        id: "warm-graphite",
        name: "Grafite Suave",
        stops: ["#1a1816", "#3d3833", "#141210"],
        glow: "rgba(120, 110, 98, 0.32)",
        previewCss: "linear-gradient(125deg, #1a1816 0%, #47423c 50%, #141210 100%)"
    }
];

export const DEFAULT_CAPTION_THEME_ID = CAPTION_THEMES[0].id;

export function getCaptionTheme(themeId?: string | null): CaptionTheme {
    return CAPTION_THEMES.find((t) => t.id === themeId) || CAPTION_THEMES[0];
}

let captionFontLoadPromise: Promise<void> | null = null;

export async function ensureCaptionFontLoaded(): Promise<void> {
    if (typeof document === "undefined" || !("fonts" in document)) return;

    if (!captionFontLoadPromise) {
        captionFontLoadPromise = (async () => {
            try {
                if (typeof FontFace !== "undefined") {
                    const latinFace = new FontFace(
                        CAPTION_FONT_NAME,
                        'url("/fonts/SpecialGothicCondensedOne-latin.woff2") format("woff2")',
                        {
                            weight: "400",
                            style: "normal",
                            unicodeRange:
                                "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"
                        }
                    );
                    const latinExtFace = new FontFace(
                        CAPTION_FONT_NAME,
                        'url("/fonts/SpecialGothicCondensedOne-latin-ext.woff2") format("woff2")',
                        {
                            weight: "400",
                            style: "normal",
                            unicodeRange:
                                "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"
                        }
                    );

                    const loadedFaces = await Promise.all([
                        latinFace.load(),
                        latinExtFace.load()
                    ]);

                    for (const face of loadedFaces) {
                        document.fonts.add(face);
                    }
                }

                await Promise.race([
                    Promise.all([
                        document.fonts.load(
                            `400 72px "${CAPTION_FONT_NAME}"`,
                            "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÉÍÓÚÃÕÇ"
                        ),
                        document.fonts.ready
                    ]),
                    new Promise((resolve) => setTimeout(resolve, 3000))
                ]);
            } catch {
                // Allow retry next time if a transient load error happened
                captionFontLoadPromise = null;
            }
        })();
    }

    await captionFontLoadPromise;
}

export function loadImageForCanvas(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const isLocal = src.startsWith("blob:") || src.startsWith("data:");
        if (!isLocal) {
            img.crossOrigin = "anonymous";
        }
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Não foi possível carregar a imagem para edição."));
        img.src = src;
    });
}

function splitIntoBalancedTwoLines(
    ctx: CanvasRenderingContext2D,
    words: string[]
): [string, string] {
    if (words.length <= 1) {
        return [words[0] || "", ""];
    }

    let bestIndex = 1;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let i = 1; i < words.length; i++) {
        const line1 = words.slice(0, i).join(" ");
        const line2 = words.slice(i).join(" ");
        const w1 = ctx.measureText(line1).width;
        const w2 = ctx.measureText(line2).width;
        // Minimize widest line, slightly preferring top-heavy balance like "PHILIP SEYMOUR / HOFFMAN"
        const score = Math.max(w1, w2) + Math.abs(w1 - w2) * 0.12 + (w2 > w1 ? 4 : 0);
        if (score < bestScore) {
            bestScore = score;
            bestIndex = i;
        }
    }

    return [words.slice(0, bestIndex).join(" "), words.slice(bestIndex).join(" ")];
}

function computeCaptionLayout(
    ctx: CanvasRenderingContext2D,
    rawText: string,
    canvasWidth: number,
    canvasHeight: number
): { lines: string[]; fontSize: number; bannerHeight: number } {
    const normalized = rawText.replace(/\r\n/g, "\n").trim().toUpperCase();
    const maxTextWidth = canvasWidth * 0.9;

    const manualLines = normalized
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter(Boolean);

    let lines: string[];
    const singleBannerHeight = Math.round(canvasHeight * 0.24);
    const idealSingleFontSize = Math.round(singleBannerHeight * 0.72);

    if (manualLines.length >= 2) {
        lines = [manualLines[0], manualLines.slice(1).join(" ")];
    } else {
        const singleLine = manualLines[0] || "";
        const words = singleLine.split(" ").filter(Boolean);

        ctx.font = `400 ${idealSingleFontSize}px ${CAPTION_FONT_STACK}`;
        const measuredSingle = ctx.measureText(singleLine).width;

        // Break into 2 centered lines when a multi-word caption is wide enough to look cramped on 1 line
        if (words.length >= 2 && measuredSingle > maxTextWidth * 1.12) {
            const [l1, l2] = splitIntoBalancedTwoLines(ctx, words);
            lines = l2 ? [l1, l2] : [l1];
        } else {
            lines = [singleLine];
        }
    }

    const isTwoLines = lines.length >= 2;
    const bannerHeight = Math.round(canvasHeight * (isTwoLines ? 0.40 : 0.24));
    let fontSize = Math.round(bannerHeight * (isTwoLines ? 0.42 : 0.72));

    // Auto-fit font size so neither line overflows horizontally
    ctx.font = `400 ${fontSize}px ${CAPTION_FONT_STACK}`;
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
    if (widest > maxTextWidth) {
        fontSize = Math.max(18, Math.floor(fontSize * (maxTextWidth / widest)));
    }

    return { lines, fontSize, bannerHeight };
}

export function drawCaptionedImageToCanvas(
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    captionText: string,
    themeId: string,
    options?: { maxDimension?: number; minDimension?: number }
): void {
    const naturalW = img.naturalWidth || img.width || 800;
    const naturalH = img.naturalHeight || img.height || 800;
    const maxDim = options?.maxDimension ?? 1080;
    const minDim = options?.minDimension ?? 640;

    let scale = 1;
    const longest = Math.max(naturalW, naturalH);
    const shortest = Math.min(naturalW, naturalH);

    if (longest > maxDim) {
        scale = maxDim / longest;
    } else if (shortest < minDim) {
        scale = Math.min(minDim / shortest, maxDim / longest);
    }

    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Draw original image
    ctx.drawImage(img, 0, 0, width, height);

    const trimmed = captionText.trim();
    if (!trimmed) return;

    const theme = getCaptionTheme(themeId);
    const { lines, fontSize, bannerHeight } = computeCaptionLayout(ctx, trimmed, width, height);
    const bannerY = height - bannerHeight;

    // Draw subtle harmonious gradient banner
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bannerY, width, bannerHeight);
    ctx.clip();

    const linear = ctx.createLinearGradient(0, bannerY, width, height);
    linear.addColorStop(0, theme.stops[0]);
    linear.addColorStop(0.52, theme.stops[1]);
    linear.addColorStop(1, theme.stops[2]);
    ctx.fillStyle = linear;
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Soft radial tonal highlight matching the velvety studio-banner sheen
    const glowX = width * 0.36;
    const glowY = bannerY + bannerHeight * 0.35;
    const glowRadius = Math.max(width, bannerHeight) * 0.62;
    const radial = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
    radial.addColorStop(0, theme.glow);
    radial.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Subtle darkening vignette at far edges for depth
    const edgeGrad = ctx.createLinearGradient(0, bannerY, 0, height);
    edgeGrad.addColorStop(0, "rgba(0, 0, 0, 0.08)");
    edgeGrad.addColorStop(0.18, "rgba(0, 0, 0, 0)");
    edgeGrad.addColorStop(1, "rgba(0, 0, 0, 0.14)");
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Draw crisp centered white text in Special Gothic Condensed One
    ctx.font = `400 ${fontSize}px ${CAPTION_FONT_STACK}`;
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.06));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.02));

    const getLineMetrics = (text: string) => {
        const metrics = ctx.measureText(text);
        const ascent =
            typeof metrics.actualBoundingBoxAscent === "number" && metrics.actualBoundingBoxAscent > 0
                ? metrics.actualBoundingBoxAscent
                : fontSize * 0.72;
        const descent =
            typeof metrics.actualBoundingBoxDescent === "number"
                ? metrics.actualBoundingBoxDescent
                : 0;
        return { ascent, descent, height: ascent + descent };
    };

    if (lines.length === 1) {
        const m = getLineMetrics(lines[0]);
        const baselineY = bannerY + (bannerHeight - m.height) / 2 + m.ascent;
        ctx.fillText(lines[0], width / 2, baselineY);
    } else {
        const m1 = getLineMetrics(lines[0]);
        const m2 = getLineMetrics(lines[1]);
        const lineGap = Math.round(fontSize * 0.16);
        const totalBlockHeight = m1.height + lineGap + m2.height;
        const blockTop = bannerY + (bannerHeight - totalBlockHeight) / 2;

        const baseline1 = blockTop + m1.ascent;
        const baseline2 = blockTop + m1.height + lineGap + m2.ascent;

        ctx.fillText(lines[0], width / 2, baseline1);
        ctx.fillText(lines[1], width / 2, baseline2);
    }

    ctx.restore();
}

export async function renderCaptionedImageFile(
    sourceUrl: string,
    captionText: string,
    themeId: string,
    fileNameBase = "item"
): Promise<{ file: File; previewUrl: string }> {
    await ensureCaptionFontLoaded();
    const img = await loadImageForCanvas(sourceUrl);

    const canvas = document.createElement("canvas");
    drawCaptionedImageToCanvas(canvas, img, captionText, themeId, {
        maxDimension: 1080,
        minDimension: 640
    });

    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
            (b) => {
                if (b) resolve(b);
                else reject(new Error("Não foi possível gerar a imagem com legenda."));
            },
            "image/jpeg",
            0.92
        );
    });

    const safeName = fileNameBase.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") || "item";
    const file = new File([blob], `${safeName}_legenda.jpg`, { type: "image/jpeg" });
    const previewUrl = URL.createObjectURL(blob);

    return { file, previewUrl };
}
