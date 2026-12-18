<script setup lang="ts">
import {
    CAPTION_THEMES,
    DEFAULT_CAPTION_THEME_ID,
    drawCaptionedImageToCanvas,
    ensureCaptionFontLoaded,
    loadImageForCanvas,
    renderCaptionedImageFile
} from "@/utils/itemCaption";

const props = defineProps<{
    modelValue: boolean;
    sourceUrl: string;
    initialText?: string;
    initialThemeId?: string;
    hasExistingCaption?: boolean;
    fileNameBase?: string;
}>();

const emit = defineEmits<{
    (e: "update:modelValue", value: boolean): void;
    (e: "apply", payload: { text: string; themeId: string; file: File; previewUrl: string }): void;
    (e: "remove"): void;
}>();

const isOpen = computed({
    get: () => props.modelValue,
    set: (val: boolean) => emit("update:modelValue", val)
});

const captionText = ref("");
const selectedThemeId = ref(DEFAULT_CAPTION_THEME_ID);
const previewCanvasRef = ref<HTMLCanvasElement | null>(null);
const loadedImage = ref<HTMLImageElement | null>(null);
const isLoadingImage = ref(false);
const isApplying = ref(false);
const loadError = ref<string | null>(null);

const drawPreview = () => {
    const canvas = previewCanvasRef.value;
    const img = loadedImage.value;
    if (!canvas || !img) return;

    drawCaptionedImageToCanvas(canvas, img, captionText.value, selectedThemeId.value, {
        maxDimension: 720,
        minDimension: 520
    });
};

const initializeModal = async () => {
    captionText.value = props.initialText || "";
    selectedThemeId.value = props.initialThemeId || DEFAULT_CAPTION_THEME_ID;
    loadError.value = null;
    loadedImage.value = null;

    if (!props.sourceUrl) return;

    isLoadingImage.value = true;
    try {
        await ensureCaptionFontLoaded();
        const img = await loadImageForCanvas(props.sourceUrl);
        loadedImage.value = img;
        await nextTick();
        drawPreview();
    } catch (err: any) {
        loadError.value = err?.message || "Não foi possível carregar a imagem para edição.";
    } finally {
        isLoadingImage.value = false;
    }
};

watch(
    () => props.modelValue,
    (open) => {
        if (open) {
            initializeModal();
        }
    }
);

watch([captionText, selectedThemeId], () => {
    if (loadedImage.value && previewCanvasRef.value) {
        drawPreview();
    }
});

watch(previewCanvasRef, () => {
    if (loadedImage.value && previewCanvasRef.value) {
        drawPreview();
    }
});

const handleApply = async () => {
    const trimmed = captionText.value.trim();
    if (!trimmed || isApplying.value) return;

    isApplying.value = true;
    try {
        const { file, previewUrl } = await renderCaptionedImageFile(
            props.sourceUrl,
            trimmed,
            selectedThemeId.value,
            props.fileNameBase || "item"
        );

        emit("apply", {
            text: trimmed,
            themeId: selectedThemeId.value,
            file,
            previewUrl
        });
        isOpen.value = false;
    } catch (err: any) {
        loadError.value = err?.message || "Erro ao aplicar legenda na imagem.";
    } finally {
        isApplying.value = false;
    }
};

const handleRemove = () => {
    emit("remove");
    isOpen.value = false;
};

const handleClose = () => {
    isOpen.value = false;
};
</script>

<template>
    <UModal v-model="isOpen" :ui="{ width: 'sm:max-w-lg', rounded: 'rounded-2xl' }">
        <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-[0_24px_60px_rgba(12,10,7,0.7)]">
            <template #header>
                <div class="flex items-center justify-between gap-2.5 sm:gap-3">
                    <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div class="tactile-well flex items-center justify-center shrink-0 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl text-yellow-400 !border-yellow-500/30">
                            <UIcon name="i-heroicons-chat-bubble-bottom-center-text-20-solid" class="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div class="min-w-0">
                            <h3 class="text-base sm:text-lg font-bold text-warm-50 truncate">
                                {{ hasExistingCaption ? "Editar legenda do item" : "Adicionar legenda ao item" }}
                            </h3>
                            <p class="text-[11px] sm:text-xs text-warm-400 line-clamp-1">
                                A legenda é gravada diretamente na imagem do item
                            </p>
                        </div>
                    </div>
                    <UButton
                        type="button"
                        color="gray"
                        variant="ghost"
                        icon="i-heroicons-x-mark-20-solid"
                        class="tactile-btn-secondary !p-1.5 shrink-0"
                        @click="handleClose"
                    />
                </div>
            </template>

            <div class="space-y-4 sm:space-y-5">
                <!-- Live Canvas Preview -->
                <div class="tactile-well rounded-xl sm:rounded-2xl p-2.5 sm:p-3 flex items-center justify-center min-h-[180px] sm:min-h-[240px]">
                    <div v-if="isLoadingImage" class="flex flex-col items-center gap-2 text-warm-400 py-8 sm:py-10">
                        <UIcon name="i-heroicons-arrow-path-20-solid" class="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-yellow-400" />
                        <span class="text-xs font-medium">Carregando imagem e fonte...</span>
                    </div>

                    <div v-else-if="loadError" class="text-center py-6 sm:py-8 px-4 space-y-1.5">
                        <UIcon name="i-heroicons-exclamation-triangle-20-solid" class="w-6 h-6 sm:w-7 sm:h-7 text-red-400 mx-auto" />
                        <p class="text-xs text-red-300 font-medium">{{ loadError }}</p>
                    </div>

                    <div v-else class="tactile-item-cover max-w-[190px] sm:max-w-[260px] w-full">
                        <canvas
                            ref="previewCanvasRef"
                            class="block w-full h-auto max-h-[210px] sm:max-h-[280px] object-contain"
                        />
                    </div>
                </div>

                <!-- Caption Text Input -->
                <div class="space-y-1.5">
                    <label class="block text-xs font-semibold text-warm-200">
                        Texto da legenda
                    </label>
                    <textarea
                        v-model="captionText"
                        rows="2"
                        maxlength="60"
                        placeholder="Ex: RIVALDO - 02 ou PHILIP SEYMOUR HOFFMAN"
                        class="tactile-input w-full px-3 py-2 sm:px-3.5 sm:py-2.5 text-sm resize-none leading-snug"
                    />
                    <p class="text-[10px] sm:text-[11px] text-warm-400 leading-relaxed">
                        Exibido em caixa alta com a fonte <span class="text-warm-200 font-medium">Special Gothic Condensed One</span>. Nomes longos quebram automaticamente em 2 linhas centralizadas (você também pode pressionar Enter para escolher a quebra).
                    </p>
                </div>

                <!-- Gradient Theme Picker -->
                <div class="space-y-2">
                    <label class="block text-xs font-semibold text-warm-200">
                        Tema de cor da legenda
                    </label>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                        <button
                            v-for="theme in CAPTION_THEMES"
                            :key="theme.id"
                            type="button"
                            @click="selectedThemeId = theme.id"
                            class="group relative flex flex-col items-start gap-1 sm:gap-1.5 p-1.5 sm:p-2 rounded-xl border-[1.5px] transition-all text-left"
                            :class="
                                selectedThemeId === theme.id
                                    ? 'border-yellow-400 bg-warm-800/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                                    : 'border-warm-700/70 bg-warm-950/60 hover:border-warm-600 hover:bg-warm-800/50'
                            "
                        >
                            <div
                                class="w-full h-6 sm:h-7 rounded-lg border border-warm-50/15 flex items-center justify-center shadow-inner"
                                :style="{ background: theme.previewCss }"
                            >
                                <span
                                    v-if="selectedThemeId === theme.id"
                                    class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-yellow-400 text-ink shadow"
                                >
                                    <UIcon name="i-heroicons-check-20-solid" class="w-3 h-3" />
                                </span>
                            </div>
                            <span
                                class="text-[10px] sm:text-[11px] font-semibold truncate w-full"
                                :class="selectedThemeId === theme.id ? 'text-yellow-300' : 'text-warm-300'"
                            >
                                {{ theme.name }}
                            </span>
                        </button>
                    </div>
                </div>

                <!-- Actions -->
                <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-3 border-t border-warm-700/60">
                    <div>
                        <UButton
                            v-if="hasExistingCaption"
                            type="button"
                            label="Remover"
                            icon="i-heroicons-trash-20-solid"
                            size="xs"
                            color="red"
                            variant="ghost"
                            class="tactile-btn-danger px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold"
                            @click="handleRemove"
                        />
                    </div>

                    <div class="flex items-center gap-2 sm:gap-2.5 ml-auto">
                        <UButton
                            type="button"
                            label="Cancelar"
                            size="xs"
                            color="gray"
                            variant="ghost"
                            class="tactile-btn-secondary px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                            @click="handleClose"
                        />
                        <UButton
                            type="button"
                            label="Aplicar legenda"
                            icon="i-heroicons-check-20-solid"
                            size="xs"
                            color="primary"
                            variant="solid"
                            class="tactile-btn-primary px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold"
                            :loading="isApplying"
                            :disabled="!captionText.trim() || isLoadingImage || Boolean(loadError)"
                            @click="handleApply"
                        />
                    </div>
                </div>
            </div>
        </UCard>
    </UModal>
</template>
