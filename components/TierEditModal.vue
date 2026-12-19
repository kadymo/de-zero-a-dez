<script setup lang="ts">
import { TIER_COLORS, getTierLabelSizeClass, getTierTextColor } from "@/utils/tiers";

const props = defineProps<{
    modelValue: boolean;
    initialLabel: string;
    initialColor: string;
    canDelete?: boolean;
}>();

const emit = defineEmits<{
    (e: "update:modelValue", value: boolean): void;
    (e: "save", payload: { label: string; color: string }): void;
    (e: "delete"): void;
}>();

const isOpen = computed({
    get: () => props.modelValue,
    set: (val: boolean) => emit("update:modelValue", val)
});

const label = ref("");
const color = ref(TIER_COLORS[0].hex);

const previewTextColor = computed(() => getTierTextColor(color.value));
const canSave = computed(() => label.value.trim().length > 0);

watch(
    () => props.modelValue,
    (open) => {
        if (open) {
            label.value = props.initialLabel || "";
            color.value = props.initialColor || TIER_COLORS[0].hex;
        }
    }
);

const handleSave = () => {
    const trimmed = label.value.trim();
    if (!trimmed) return;
    emit("save", {
        label: trimmed,
        color: color.value
    });
    isOpen.value = false;
};

const handleDelete = () => {
    emit("delete");
    isOpen.value = false;
};
</script>

<template>
    <UModal v-model="isOpen" :ui="{ width: 'sm:max-w-lg', rounded: 'rounded-2xl' }">
        <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-2xl">
            <template #header>
                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="tactile-well flex items-center justify-center shrink-0 p-2.5 rounded-xl text-yellow-400 !border-yellow-500/30">
                            <UIcon name="i-heroicons-swatch-20-solid" class="w-5 h-5" />
                        </div>
                        <div>
                            <h3 class="text-base sm:text-lg font-bold text-warm-50">Editar categoria</h3>
                            <p class="text-xs text-warm-400">Personalize o nome e a cor desta linha da Tier List.</p>
                        </div>
                    </div>

                    <UButton
                        color="gray"
                        variant="ghost"
                        icon="i-heroicons-x-mark-20-solid"
                        class="tactile-btn-secondary !p-1.5"
                        @click="isOpen = false"
                    />
                </div>
            </template>

            <form @submit.prevent="handleSave" class="space-y-5">
                <!-- Live Preview + Name Input -->
                <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                    <div
                        class="tactile-score-badge shrink-0 w-full sm:w-28 min-h-[64px] sm:min-h-[76px] px-2.5 py-2 rounded-xl flex items-center justify-center text-center font-extrabold leading-snug whitespace-normal break-words [overflow-wrap:anywhere] transition-colors duration-150"
                        :class="getTierLabelSizeClass(label.trim() || 'Tier', 'preview')"
                        :style="{
                            backgroundColor: color,
                            color: previewTextColor
                        }"
                    >
                        {{ label.trim() || "Tier" }}
                    </div>

                    <div class="flex-1 space-y-1.5">
                        <label class="block text-xs font-semibold uppercase tracking-[0.05em] text-warm-400">
                            Nome da categoria
                        </label>
                        <UInput
                            v-model="label"
                            maxlength="32"
                            placeholder="Ex: S, Obra-prima, Lendário..."
                            size="md"
                            color="gray"
                            autocomplete="off"
                            :ui="{
                                base: 'tactile-input',
                                color: {
                                    gray: {
                                        outline: 'tactile-input'
                                    }
                                }
                            }"
                        />
                    </div>
                </div>

                <!-- Color Palette Picker -->
                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <label class="block text-xs font-semibold uppercase tracking-[0.05em] text-warm-400">
                            Cor da categoria
                        </label>
                        <span class="text-[11px] font-medium text-warm-400">
                            {{ TIER_COLORS.find((c) => c.hex.toLowerCase() === color.toLowerCase())?.name || color }}
                        </span>
                    </div>

                    <div class="tactile-well p-3 rounded-xl grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                        <button
                            v-for="option in TIER_COLORS"
                            :key="option.hex"
                            type="button"
                            :title="option.name"
                            :aria-label="`Selecionar cor ${option.name}`"
                            @click="color = option.hex"
                            class="relative h-9 w-full rounded-lg border-[1.5px] transition-all duration-150 flex items-center justify-center cursor-pointer"
                            :class="[
                                color.toLowerCase() === option.hex.toLowerCase()
                                    ? 'scale-105 border-warm-50 ring-2 ring-yellow-400/75 ring-offset-2 ring-offset-warm-950'
                                    : 'border-warm-950/35 hover:scale-105 hover:border-warm-50/70'
                            ]"
                            :style="{
                                backgroundColor: option.hex,
                                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 0 rgba(18,15,12,0.45)'
                            }"
                        >
                            <UIcon
                                v-if="color.toLowerCase() === option.hex.toLowerCase()"
                                name="i-heroicons-check-20-solid"
                                class="w-4 h-4"
                                :style="{ color: option.textColor }"
                            />
                        </button>
                    </div>
                </div>

                <!-- Actions -->
                <div class="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-warm-700/60">
                    <div>
                        <UButton
                            v-if="canDelete"
                            type="button"
                            @click="handleDelete"
                            label="Excluir linha"
                            variant="ghost"
                            size="sm"
                            icon="i-heroicons-trash-20-solid"
                            class="tactile-btn-danger w-full sm:w-auto px-3.5 py-2 text-xs sm:text-sm font-semibold"
                        />
                    </div>

                    <div class="flex items-center justify-end gap-2.5">
                        <UButton
                            type="button"
                            @click="isOpen = false"
                            label="Cancelar"
                            variant="ghost"
                            color="gray"
                            size="sm"
                            class="tactile-btn-secondary px-4 py-2 text-xs sm:text-sm font-semibold"
                        />
                        <UButton
                            type="submit"
                            label="Salvar"
                            color="primary"
                            size="sm"
                            icon="i-heroicons-check-20-solid"
                            :disabled="!canSave"
                            class="tactile-btn-primary px-5 py-2 text-xs sm:text-sm font-bold"
                        />
                    </div>
                </div>
            </form>
        </UCard>
    </UModal>
</template>
