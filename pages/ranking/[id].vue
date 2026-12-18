<script setup lang="ts">
import type { Upload } from "@/types";
import { isVideoUrl, validateMediaFile } from "@/utils/media";
import { useStorage } from "@vueuse/core";
import draggable from "vuedraggable";
import { toPng } from "html-to-image";

const { status } = useAuth();
const route = useRoute();
const toast = useToast();

const isAuthenticated = computed(() => status.value === "authenticated");

const aspectRatio = ref("square");
const exportItemStyle = computed(() => {
    if (aspectRatio.value === "poster") {
        return { width: "66px", height: "88px" };
    }
    if (aspectRatio.value === "widescreen") {
        return { width: "80px", height: "45px" };
    }
    return { width: "74px", height: "74px" };
});
const userSelectedAspectRatio = ref(false);
const selectAspectRatio = (value: string) => {
    userSelectedAspectRatio.value = true;
    aspectRatio.value = value;
};
const aspectRatioOptions = [
    {
        name: "square",
        value: "square",
        label: "1:1 Quadrado",
        icon: "i-heroicons-square-2-stack-20-solid"
    },
    {
        name: "poster",
        value: "poster",
        label: "3:4 Retrato",
        icon: "i-heroicons-rectangle-stack-20-solid"
    },
    {
        name: "widescreen",
        value: "widescreen",
        label: "16:9 Paisagem",
        icon: "i-heroicons-computer-desktop-20-solid"
    }
];

const columns = useStorage(`columns_${route.params.id}`, [
    { index: 0, items: ["/transparent.png"] },
    { index: 1, items: ["/transparent.png"] },
    { index: 2, items: ["/transparent.png"] },
    { index: 3, items: ["/transparent.png"] },
    { index: 4, items: ["/transparent.png"] },
    { index: 5, items: ["/transparent.png"] },
    { index: 6, items: ["/transparent.png"] },
    { index: 7, items: ["/transparent.png"] },
    { index: 8, items: ["/transparent.png"] },
    { index: 9, items: ["/transparent.png"] },
    { index: 10, items: ["/transparent.png"] }
]);

const { data: template } = await useFetch(`/api/templates/${route.params.id}`);

const storedUploads = useStorage<string[]>(`uploads_${route.params.id}`, []);

const displayedItems = computed({
    get() {
        const allItems = [...(template.value?.items || []), ...storedUploads.value];
        return allItems.filter((i) => !JSON.stringify(columns.value).includes(i));
    },
    set(val) {
        // vuedraggable setter
    }
});

const { data: userRankings } = await useFetch<any[]>("/api/user/rankings");
const savedRanking = userRankings.value?.find((r: any) => r.templateId === route.params.id);
if (savedRanking && Array.isArray(savedRanking.columns)) columns.value = savedRanking.columns as any;

const validTemplateItems = computed(() => new Set([
    ...(template.value?.items || []),
    ...storedUploads.value,
    "/transparent.png"
]));

const cleanColumns = (colsList: any[]) => {
    const validSet = validTemplateItems.value;
    return [...colsList]
        .sort((a: any, b: any) => a.index - b.index)
        .map((col: any) => ({
            ...col,
            items: (col.items || []).filter((itemUrl: string) => validSet.has(itemUrl))
        }));
};

watch([template, storedUploads], () => {
    if (columns.value) {
        columns.value = cleanColumns(columns.value);
    }
}, { immediate: true });

const classifyDefaultAspectRatio = (width: number, height: number): "square" | "poster" => {
    if (!width || !height) return "square";
    const ratio = width / height;
    // Geometric midpoint between 3:4 (0.75) and 1:1 (1.0) is ~0.866; landscape/16:9 defaults to 1:1
    return ratio < Math.sqrt(3 / 4) ? "poster" : "square";
};

const probeMediaAspectRatio = (url: string): Promise<"square" | "poster" | null> => {
    return new Promise((resolve) => {
        let settled = false;
        const finish = (result: "square" | "poster" | null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };

        const timer = setTimeout(() => finish(null), 4000);

        if (isVideoUrl(url)) {
            const video = document.createElement("video");
            video.preload = "metadata";
            video.muted = true;
            video.onloadedmetadata = () => finish(classifyDefaultAspectRatio(video.videoWidth, video.videoHeight));
            video.onerror = () => finish(null);
            video.src = url;
        } else {
            const img = new Image();
            img.onload = () => finish(classifyDefaultAspectRatio(img.naturalWidth, img.naturalHeight));
            img.onerror = () => finish(null);
            img.src = url;
        }
    });
};

const detectIdealAspectRatio = async (itemUrls: string[]) => {
    if (!process.client || userSelectedAspectRatio.value) return;
    const sample = itemUrls.filter((u) => u && u !== "/transparent.png").slice(0, 15);
    if (!sample.length) return;

    const results = await Promise.all(sample.map((url) => probeMediaAspectRatio(url)));
    if (userSelectedAspectRatio.value) return;

    const counts: Record<"square" | "poster", number> = {
        square: 0,
        poster: 0
    };

    for (const res of results) {
        if (res) counts[res] += 1;
    }

    const total = counts.square + counts.poster;
    if (!total) return;

    aspectRatio.value = counts.poster > counts.square ? "poster" : "square";
};

watch(
    () => route.params.id,
    () => {
        userSelectedAspectRatio.value = false;
    }
);

watch(
    () => template.value?.items,
    (items) => {
        if (process.client && Array.isArray(items) && items.length) {
            detectIdealAspectRatio(items);
        }
    },
    { immediate: true }
);

const modal = ref(false);
const shareModal = ref(false);
const videoModal = ref(false);
const selectedVideoUrl = ref<string | null>(null);

const openVideoModal = (url: string) => {
    if (isVideoUrl(url)) {
        selectedVideoUrl.value = url;
        videoModal.value = true;
    }
};

const closeVideoModal = () => {
    videoModal.value = false;
    selectedVideoUrl.value = null;
};

const items = ref<FileList | null>(null);
const isUploading = ref(false);
const isSaving = ref(false);
const isExporting = ref(false);
const exportedImage = ref<string | null>(null);
const exportCardRef = ref<HTMLElement | null>(null);

const handleFileSelected = (e: InputEvent) => {
    const files = (e.target as HTMLInputElement).files;
    items.value = files;
};

const handleUploadSubmit = async () => {
    if (items.value && items.value.length) {
        for (let i = 0; i < items.value.length; i++) {
            const file = items.value[i];
            const validation = validateMediaFile(file);
            if (!validation.valid) {
                toast.add({
                    id: "file_error",
                    title: "Arquivo não aceito",
                    description: validation.error,
                    color: "red",
                    timeout: 8000
                });
                return;
            }
        }

        isUploading.value = true;

        const formData = new FormData();
        formData.append("upload_preset", "ml_default");
        formData.append("folder", "De Zero a Dez");

        const filesUrls = [];
        for (let i = 0; i < items.value.length; i++) {
            formData.append("file", items.value[i]);

            const { data: fileUpload } = await useFetch<Upload>(
                "https://api.cloudinary.com/v1_1/dcxlgeobi/auto/upload",
                {
                    method: "POST",
                    body: formData
                }
            );

            filesUrls.push(fileUpload.value?.secure_url);
        }

        const validItems = filesUrls.filter((i) => i !== undefined);
        if (validItems) storedUploads.value.push(...validItems);

        isUploading.value = false;
        modal.value = false;
        toast.add({
            id: "upload_success",
            title: "Itens adicionados com sucesso!",
            color: "green"
        });
    }
};

const saveRanking = async () => {
    isSaving.value = true;

    const { error } = await useFetch("/api/rankings", {
        method: "POST",
        body: {
            templateId: route.params.id,
            columns: columns.value
        }
    });

    if (error.value) {
        toast.add({
            id: "error",
            title: "Não foi possível salvar o ranking.",
            description: "Tente novamente mais tarde.",
            color: "red"
        });

        isSaving.value = false;
        return;
    }

    toast.add({
        id: "success",
        title: "Ranking salvo com sucesso!",
        description: "Confira todos os seus rankings salvos no seu perfil.",
        color: "green"
    });

    isSaving.value = false;
};

const handleShare = async () => {
    if (!exportCardRef.value) return;
    isExporting.value = true;

    try {
        const dataUrl = await toPng(exportCardRef.value, {
            quality: 0.95,
            pixelRatio: 2,
            cacheBust: true
        });
        exportedImage.value = dataUrl;
        shareModal.value = true;
    } catch (err) {
        console.error("Export image failed", err);
        toast.add({
            id: "export_error",
            title: "Não foi possível gerar a imagem do ranking.",
            description: "Tente novamente mais tarde.",
            color: "red"
        });
    } finally {
        isExporting.value = false;
    }
};

const downloadImage = () => {
    if (!exportedImage.value) return;
    const link = document.createElement("a");
    const name = template.value?.name ? template.value.name.toLowerCase().replace(/\s+/g, "-") : "de-zero-a-dez";
    link.download = `ranking-${name}.png`;
    link.href = exportedImage.value;
    link.click();
    toast.add({
        id: "downloaded",
        title: "Imagem do ranking salva!",
        color: "green"
    });
};

const copyImageToClipboard = async () => {
    if (!exportedImage.value) return;
    try {
        const response = await fetch(exportedImage.value);
        const blob = await response.blob();
        await navigator.clipboard.write([
            new ClipboardItem({ [blob.type]: blob })
        ]);
        toast.add({
            id: "copied",
            title: "Imagem copiada para a área de transferência!",
            color: "green"
        });
    } catch (e) {
        downloadImage();
    }
};

const resetRanking = () => {
    columns.value = [
        { index: 0, items: ["/transparent.png"] },
        { index: 1, items: ["/transparent.png"] },
        { index: 2, items: ["/transparent.png"] },
        { index: 3, items: ["/transparent.png"] },
        { index: 4, items: ["/transparent.png"] },
        { index: 5, items: ["/transparent.png"] },
        { index: 6, items: ["/transparent.png"] },
        { index: 7, items: ["/transparent.png"] },
        { index: 8, items: ["/transparent.png"] },
        { index: 9, items: ["/transparent.png"] },
        { index: 10, items: ["/transparent.png"] }
    ];
    toast.add({
        id: "reset",
        title: "Ranking reiniciado.",
        color: "gray"
    });
};

const getScoreColorClass = (score: number) => {
    switch (score) {
        case 10:
            return "tactile-score-badge bg-sky-500 text-ink font-black ring-1 ring-sky-300/50";
        case 9:
            return "tactile-score-badge bg-emerald-400 text-ink font-black";
        case 8:
            return "tactile-score-badge bg-emerald-500 text-ink font-black";
        case 7:
            return "tactile-score-badge bg-lime-400 text-ink font-black";
        case 6:
            return "tactile-score-badge bg-lime-500 text-ink font-black";
        case 5:
            return "tactile-score-badge bg-yellow-400 text-ink font-black";
        case 4:
            return "tactile-score-badge bg-amber-400 text-ink font-black";
        case 3:
            return "tactile-score-badge bg-orange-500 text-ink font-black";
        case 2:
            return "tactile-score-badge bg-orange-500 text-ink font-black";
        case 1:
            return "tactile-score-badge bg-rose-500 text-ink font-black";
        case 0:
            return "tactile-score-badge bg-red-500 text-ink font-black";
        default:
            return "tactile-score-badge bg-warm-800 text-warm-200 font-bold";
    }
};

const getItemKey = (item: any) => item;
</script>

<template>
    <ClientOnly>
        <div class="content min-h-screen flex flex-col justify-between">
            <div>
                <Header />

                <main class="max-w-[1400px] mx-auto px-3 sm:px-6 py-4 sm:py-6" v-if="template">
                    <!-- Top Navigation & Theme Title -->
                    <div class="tactile-surface mb-4 sm:mb-6 flex flex-row items-center justify-between gap-2.5 sm:gap-4 p-3 sm:p-5 rounded-xl sm:rounded-2xl">
                        <div class="flex items-center gap-2.5 sm:gap-4 min-w-0">
                            <UButton
                                to="/"
                                icon="i-heroicons-arrow-left-20-solid"
                                variant="ghost"
                                size="sm"
                                class="tactile-btn-secondary !p-2 sm:!p-2.5 shrink-0"
                            />
                            <NuxtImg
                                v-if="template.cover"
                                :src="template.cover"
                                class="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl object-cover border-[1.5px] border-warm-700/80 shadow-sm shrink-0"
                            />
                            <div class="min-w-0">
                                <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.06em] text-yellow-400 flex items-center gap-1">
                                    <UIcon name="i-heroicons-chart-bar-20-solid" class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" /> Tema
                                </span>
                                <h1 class="text-sm sm:text-xl md:text-2xl font-extrabold text-warm-50 leading-tight line-clamp-2">
                                    {{ template.name }}
                                </h1>
                            </div>
                        </div>

                        <!-- Reset Button -->
                        <div class="flex items-center shrink-0">
                            <UButton
                                @click="resetRanking"
                                icon="i-heroicons-arrow-path-20-solid"
                                variant="ghost"
                                size="xs"
                                class="tactile-btn-secondary px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                            >
                                <span class="hidden sm:inline">Reiniciar</span>
                            </UButton>
                        </div>
                    </div>

                    <!-- Ranking Grid Section: Horizontal Columns 0 to 10 -->
                    <div class="space-y-4 sm:space-y-6">
                        <!-- Score Columns (0 to 10 Side by Side Horizontally — Fixed Order) -->
                        <div class="tactile-surface rounded-xl sm:rounded-2xl p-2.5 sm:p-4">
                            <div class="flex flex-row justify-between gap-1.5 sm:gap-3 overflow-x-auto min-h-[250px] sm:min-h-[380px] pb-1.5 sm:pb-2">
                                <div
                                    v-for="element in columns"
                                    :key="element.index"
                                    class="tactile-well flex flex-col flex-1 min-w-[66px] sm:min-w-[96px] md:min-w-[102px] items-center gap-1.5 sm:gap-2.5 rounded-lg sm:rounded-xl p-1.5 sm:p-2"
                                >
                                        <!-- Score Header Badge (0-10) -->
                                        <div
                                            :class="getScoreColorClass(element.index)"
                                            class="w-full py-1 sm:py-2 rounded-lg sm:rounded-[10px] text-center font-black text-base sm:text-xl md:text-2xl flex-shrink-0 tabular-nums"
                                        >
                                            {{ element.index }}
                                        </div>

                                        <!-- Vertical Droppable Item Stack inside Column -->
                                        <draggable
                                            :list="element.items"
                                            :item-key="getItemKey"
                                            :animation="200"
                                            easing="cubic-bezier(0.22, 1, 0.36, 1)"
                                            ghost-class="ranking-drag-ghost"
                                            chosen-class="ranking-drag-chosen"
                                            drag-class="ranking-drag-active"
                                            tag="ul"
                                            group="items"
                                            class="w-full flex-1 flex flex-col items-center gap-1.5 sm:gap-2 min-h-[200px] sm:min-h-[320px] p-1 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/40 overflow-y-auto"
                                        >
                                            <template #item="{ element: item }">
                                                <li
                                                    v-if="item !== '/transparent.png'"
                                                    @click="openVideoModal(item)"
                                                    class="group cursor-grab active:cursor-grabbing flex-shrink-0"
                                                >
                                                    <div class="tactile-item-cover">
                                                        <video
                                                            v-if="isVideoUrl(item)"
                                                            :src="item"
                                                            :class="{
                                                                'h-14 w-14 sm:h-20 sm:w-20 md:h-22 md:w-22': aspectRatio === 'square',
                                                                'aspect-[3/4] h-[72px] w-[54px] sm:h-24 sm:w-[72px] md:h-26 md:w-[78px]': aspectRatio === 'poster',
                                                                'aspect-video h-10 w-[70px] sm:h-14 sm:w-24 md:h-16 md:w-28': aspectRatio === 'widescreen'
                                                            }"
                                                            class="block object-cover pointer-events-none"
                                                            muted
                                                            preload="metadata"
                                                        />
                                                        <NuxtImg
                                                            v-else
                                                            :src="item"
                                                            :class="{
                                                                'h-14 w-14 sm:h-20 sm:w-20 md:h-22 md:w-22': aspectRatio === 'square',
                                                                'aspect-[3/4] h-[72px] w-[54px] sm:h-24 sm:w-[72px] md:h-26 md:w-[78px]': aspectRatio === 'poster',
                                                                'aspect-video h-10 w-[70px] sm:h-14 sm:w-24 md:h-16 md:w-28': aspectRatio === 'widescreen'
                                                            }"
                                                            class="block object-cover pointer-events-none"
                                                            quality="75"
                                                            loading="lazy"
                                                        />

                                                        <div
                                                            v-if="isVideoUrl(item)"
                                                            class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-0.5 sm:p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm"
                                                        >
                                                            <UIcon name="i-heroicons-play-solid" class="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                                        </div>
                                                    </div>
                                                </li>
                                            </template>
                                        </draggable>
                                </div>
                            </div>
                        </div>

                        <!-- Unranked Items Pool & Aspect Controls Header -->
                        <div class="tactile-surface rounded-xl sm:rounded-2xl p-3 sm:p-5 space-y-3 sm:space-y-4">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 sm:pb-3.5 border-b border-warm-700/60">
                                <div>
                                    <h3 class="text-sm sm:text-base font-bold text-warm-50 flex items-center gap-2">
                                        <UIcon name="i-heroicons-photo-20-solid" class="text-yellow-400 w-4 h-4 sm:w-5 sm:h-5" />
                                        Itens Disponíveis
                                        <span class="tactile-pill !py-0.5 !px-2 !text-[11px] sm:!text-xs">
                                            {{ displayedItems.length }}
                                        </span>
                                    </h3>
                                    <p class="text-[11px] sm:text-xs text-warm-400 mt-0.5 sm:mt-1">
                                        Arraste os itens para as colunas de 0 a 10 acima. Clique em um vídeo para assistir.
                                    </p>
                                </div>

                                <div class="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3">
                                    <!-- Aspect Ratio Controls -->
                                    <div class="tactile-well flex items-center gap-1 p-1 rounded-xl">
                                        <button
                                            v-for="option in aspectRatioOptions"
                                            :key="option.name"
                                            @click="selectAspectRatio(option.value)"
                                            :class="[
                                                aspectRatio === option.value
                                                    ? 'tactile-btn-classify !rounded-lg font-bold'
                                                    : 'text-warm-400 hover:text-warm-100 hover:bg-warm-800/60 rounded-lg'
                                            ]"
                                            class="px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 transition-all tabular-nums"
                                        >
                                            <UIcon :name="option.icon" class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                            <span>{{ option.label.split(' ')[0] }}</span>
                                        </button>
                                    </div>

                                    <UButton
                                        @click="modal = true"
                                        label="Adicionar itens"
                                        variant="ghost"
                                        size="xs"
                                        icon="i-heroicons-plus-20-solid"
                                        class="tactile-btn-secondary px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                                    />
                                </div>
                            </div>

                            <!-- Unranked Draggable Container -->
                            <draggable
                                v-model="displayedItems"
                                :item-key="getItemKey"
                                :animation="200"
                                easing="cubic-bezier(0.22, 1, 0.36, 1)"
                                ghost-class="ranking-drag-ghost"
                                chosen-class="ranking-drag-chosen"
                                drag-class="ranking-drag-active"
                                tag="ul"
                                group="items"
                                class="tactile-well flex min-h-[84px] sm:min-h-[110px] flex-wrap items-center gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl"
                            >
                                <template #item="{ element: item }">
                                    <li
                                        @click="openVideoModal(item)"
                                        class="group cursor-grab active:cursor-grabbing flex-shrink-0"
                                    >
                                        <div class="tactile-item-cover">
                                            <video
                                                v-if="isVideoUrl(item)"
                                                :src="item"
                                                :class="{
                                                    'h-14 w-14 sm:h-20 sm:w-20 md:h-22 md:w-22': aspectRatio === 'square',
                                                    'aspect-[3/4] h-[72px] w-[54px] sm:h-24 sm:w-[72px] md:h-26 md:w-[78px]': aspectRatio === 'poster',
                                                    'aspect-video h-10 w-[70px] sm:h-14 sm:w-24 md:h-16 md:w-28': aspectRatio === 'widescreen'
                                                }"
                                                class="block object-cover pointer-events-none"
                                                muted
                                                preload="metadata"
                                            />
                                            <NuxtImg
                                                v-else
                                                :src="item"
                                                :class="{
                                                    'h-14 w-14 sm:h-20 sm:w-20 md:h-22 md:w-22': aspectRatio === 'square',
                                                    'aspect-[3/4] h-[72px] w-[54px] sm:h-24 sm:w-[72px] md:h-26 md:w-[78px]': aspectRatio === 'poster',
                                                    'aspect-video h-10 w-[70px] sm:h-14 sm:w-24 md:h-16 md:w-28': aspectRatio === 'widescreen'
                                                }"
                                                class="block object-cover pointer-events-none"
                                                quality="75"
                                                loading="lazy"
                                            />

                                            <div
                                                v-if="isVideoUrl(item)"
                                                class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-0.5 sm:p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm"
                                            >
                                                <UIcon name="i-heroicons-play-solid" class="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                            </div>
                                        </div>
                                    </li>
                                </template>
                            </draggable>
                        </div>

                        <!-- Bottom Action Bar -->
                        <div class="tactile-surface sticky bottom-2.5 sm:bottom-4 z-40 flex items-center justify-between gap-2 sm:gap-4 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl backdrop-blur-xl !bg-warm-900/95">
                            <UButton
                                to="/"
                                variant="ghost"
                                size="sm"
                                icon="i-heroicons-arrow-left-20-solid"
                                class="tactile-btn-secondary px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                            >
                                <span class="hidden sm:inline">Voltar à Home</span>
                                <span class="sm:hidden">Voltar</span>
                            </UButton>

                            <div class="flex items-center gap-2 sm:gap-3">
                                <UButton
                                    @click="handleShare"
                                    label="Compartilhar"
                                    variant="ghost"
                                    size="sm"
                                    icon="i-heroicons-share-20-solid"
                                    :loading="isExporting"
                                    class="tactile-btn-secondary px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold"
                                />

                                <UTooltip :text="!isAuthenticated ? 'Faça login para salvar um ranking' : ''">
                                    <UButton
                                        @click="saveRanking"
                                        label="Salvar"
                                        variant="solid"
                                        size="sm"
                                        color="primary"
                                        icon="i-heroicons-bookmark-20-solid"
                                        :loading="isSaving"
                                        :disabled="!isAuthenticated"
                                        class="tactile-btn-primary px-3.5 py-1.5 sm:px-6 sm:py-2 text-xs sm:text-sm font-bold"
                                    />
                                </UTooltip>
                            </div>
                        </div>
                    </div>

                    <!-- Add Items Modal -->
                    <UModal v-model="modal" :ui="{ width: 'sm:max-w-md', rounded: 'rounded-2xl' }">
                        <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-2xl">
                            <template #header>
                                <div class="flex items-center gap-3">
                                    <div class="tactile-well flex items-center justify-center shrink-0 p-2.5 rounded-xl text-yellow-400 !border-yellow-500/30">
                                        <UIcon name="i-heroicons-photo-20-solid" class="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 class="text-lg font-bold text-warm-50">Adicionar novos itens</h3>
                                        <p class="text-xs text-warm-400">Estes itens ficarão visíveis apenas na sua sessão.</p>
                                    </div>
                                </div>
                            </template>

                            <form @submit.prevent="handleUploadSubmit" class="space-y-4">
                                <UInput
                                    @change="handleFileSelected"
                                    type="file"
                                    multiple
                                    accept="image/*,video/*"
                                    size="md"
                                    color="gray"
                                />
                                <p class="mt-1 text-xs text-warm-400">Imagens (máx 1MB) e Vídeos (máx 10MB).</p>
                                <div class="flex justify-end gap-3 pt-2">
                                    <UButton
                                        @click="modal = false"
                                        label="Cancelar"
                                        variant="ghost"
                                        color="gray"
                                        class="tactile-btn-secondary px-4 font-semibold"
                                    />
                                    <UButton
                                        :loading="isUploading"
                                        type="submit"
                                        label="Upload e Adicionar"
                                        color="primary"
                                        class="tactile-btn-primary px-5 font-bold"
                                    />
                                </div>
                            </form>
                        </UCard>
                    </UModal>

                    <!-- Video Player Modal -->
                    <UModal v-model="videoModal" @close="closeVideoModal" :ui="{ width: 'sm:max-w-3xl', rounded: 'rounded-2xl' }">
                        <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-2xl">
                            <template #header>
                                <div class="flex items-center justify-between gap-3">
                                    <div class="flex items-center gap-3">
                                        <div class="tactile-well flex items-center justify-center shrink-0 p-2.5 rounded-2xl text-yellow-400 !border-yellow-500/30">
                                            <UIcon name="i-heroicons-video-camera-20-solid" class="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h3 class="text-lg font-bold text-warm-50">Reprodução de Vídeo</h3>
                                            <p class="text-xs text-warm-400">Assista ao vídeo em alta qualidade</p>
                                        </div>
                                    </div>
                                    <UButton
                                        color="gray"
                                        variant="ghost"
                                        icon="i-heroicons-x-mark-20-solid"
                                        class="tactile-btn-secondary !p-1.5"
                                        @click="closeVideoModal"
                                    />
                                </div>
                            </template>

                            <div class="tactile-well relative overflow-hidden rounded-xl !bg-[#141210] flex items-center justify-center min-h-[300px] max-h-[75vh]">
                                <video
                                    v-if="selectedVideoUrl"
                                    :src="selectedVideoUrl"
                                    controls
                                    autoplay
                                    class="w-full max-h-[75vh] object-contain rounded-xl"
                                ></video>
                            </div>
                        </UCard>
                    </UModal>

                    <!-- Share / Image Export Modal -->
                    <UModal v-model="shareModal" :ui="{ width: 'sm:max-w-2xl', rounded: 'rounded-2xl' }">
                        <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-2xl">
                            <template #header>
                                <div class="flex items-center justify-between">
                                    <div class="flex items-center gap-3">
                                        <div class="tactile-well flex items-center justify-center shrink-0 p-2.5 rounded-xl text-yellow-400 !border-yellow-500/30">
                                            <UIcon name="i-heroicons-sparkles-20-solid" class="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h3 class="text-lg font-bold text-warm-50">Compartilhar Ranking</h3>
                                            <p class="text-xs text-warm-400">Sua imagem HD do ranking foi gerada!</p>
                                        </div>
                                    </div>
                                </div>
                            </template>

                            <div class="space-y-4">
                                <div v-if="exportedImage" class="tactile-well overflow-hidden rounded-xl max-h-[420px] overflow-y-auto p-2.5">
                                    <img :src="exportedImage" class="w-full h-auto rounded-lg object-contain" alt="Preview do Ranking" />
                                </div>

                                <div class="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                                    <UButton
                                        @click="copyImageToClipboard"
                                        label="Copiar Imagem"
                                        variant="ghost"
                                        size="md"
                                        icon="i-heroicons-document-duplicate-20-solid"
                                        class="tactile-btn-secondary w-full sm:w-auto px-4 font-semibold"
                                    />
                                    <UButton
                                        @click="downloadImage"
                                        label="Baixar"
                                        variant="solid"
                                        color="primary"
                                        size="md"
                                        icon="i-heroicons-arrow-down-tray-20-solid"
                                        class="tactile-btn-primary w-full sm:w-auto px-6 font-bold"
                                    />
                                </div>
                            </div>
                        </UCard>
                    </UModal>

                    <!-- Hidden Off-Screen HD Poster Render Element -->
                    <div class="fixed -left-[9999px] top-0 pointer-events-none z-[-100]">
                        <div
                            ref="exportCardRef"
                            class="w-[1200px] bg-warm-950 p-8 text-warm-100 font-sans border-[1.5px] border-warm-700/80 rounded-3xl space-y-6 shadow-2xl"
                            class="w-[1280px] bg-warm-950 p-6 text-warm-100 font-sans border-[1.5px] border-warm-700/80 rounded-3xl space-y-6 shadow-2xl"
                        >
                            <!-- Poster Header -->
                            <div class="border-b border-warm-700/60 pb-6">
                            <div class="border-b border-warm-700/60 pb-5">
                                <div>
                                    <span class="text-xs font-bold uppercase tracking-[0.06em] text-yellow-400 block">
                                        Tema
                                    </span>
                                    <h2 class="text-3xl font-extrabold text-warm-50 leading-tight mt-1">
                                        {{ template?.name }}
                                    </h2>
                                </div>
                            </div>

                            <!-- 11 Horizontal Score Columns (0 to 10) HD Poster Layout -->
                            <div class="flex flex-row justify-between gap-3 p-4 rounded-2xl bg-warm-900 border-[1.5px] border-warm-700/70">
                            <div class="flex flex-row justify-between gap-2 p-3 rounded-2xl bg-warm-900 border-[1.5px] border-warm-700/70">
                                <div
                                    v-for="col in columns"
                                    :key="col.index"
                                    class="flex flex-col flex-1 min-w-[90px] items-center gap-2 rounded-xl bg-[#181613] p-2 border border-warm-700/60"
                                    class="flex flex-col flex-1 min-w-0 items-center gap-2 rounded-xl bg-[#181613] p-1.5 border border-warm-700/60"
                                >
                                    <!-- Score Badge Header -->
                                    <div
                                        :class="getScoreColorClass(col.index)"
                                        class="w-full py-2.5 rounded-lg text-center font-black text-2xl tabular-nums"
                                    >
                                        {{ col.index }}
                                    </div>

                                    <!-- Items inside column -->
                                    <div class="w-full flex-1 flex flex-col items-center gap-2 min-h-[300px] p-1.5 rounded-lg border border-dashed border-zinc-800/60 bg-zinc-900/40">
                                    <div class="w-full flex-1 flex flex-col items-center gap-2 min-h-[300px] p-1 rounded-lg border border-dashed border-zinc-800/60 bg-zinc-900/40">
                                        <template v-for="item in col.items">
                                            <template v-if="item && item !== '/transparent.png'">
                                                <div
                                                    :key="'cover-' + item"
                                                    class="tactile-item-cover flex-shrink-0"
                                                    :style="exportItemStyle"
                                                >
                                                    <video
                                                        v-if="isVideoUrl(item)"
                                                        :src="item"
                                                        :class="{
                                                            'h-16 w-16': aspectRatio === 'square',
                                                            'aspect-[3/4] h-20 w-15': aspectRatio === 'poster',
                                                            'aspect-video h-12 w-20': aspectRatio === 'widescreen'
                                                        }"
                                                        :style="exportItemStyle"
                                                        class="block object-cover"
                                                        muted
                                                        preload="metadata"
                                                    />
                                                    <img
                                                    <div
                                                        v-else
                                                        :src="item"
                                                        :class="{
                                                            'h-16 w-16': aspectRatio === 'square',
                                                            'aspect-[3/4] h-20 w-15': aspectRatio === 'poster',
                                                            'aspect-video h-12 w-20': aspectRatio === 'widescreen'
                                                        role="img"
                                                        :style="{
                                                            ...exportItemStyle,
                                                            backgroundImage: `url(${JSON.stringify(item)})`,
                                                            backgroundSize: 'cover',
                                                            backgroundPosition: 'center',
                                                            backgroundRepeat: 'no-repeat'
                                                        }"
                                                        class="block object-cover"
                                                    />
                                                </div>
                                            </template>
                                        </template>
                                    </div>
                                </div>
                            </div>

                            <!-- Poster Footer Branding -->
                            <div class="flex items-center justify-between pt-4 border-t border-warm-700/60 text-xs text-warm-400">
                                <span>Classificado em de-zero-a-dez.vercel.app • Monte seu ranking de 0 a 10</span>
                                <span class="font-semibold text-yellow-400">De Zero a Dez</span>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    </ClientOnly>
</template>



