<script setup lang="ts">
import type { Template } from "@prisma/client";

export interface ExtendedTemplate extends Template {
    showCreator?: boolean;
    views?: number;
    shares?: number;
    user?: {
        name?: string | null;
        image?: string | null;
    } | null;
    _count?: {
        rankings?: number;
    };
}

defineProps<{
    templates: ExtendedTemplate[];
    action?: "edit" | "delete";
}>();

const emit = defineEmits(["edit"]);

const shouldShowCreator = (template: ExtendedTemplate) => {
    return template.showCreator !== false && Boolean(template.user?.name);
};

const formatCompactCount = (value: number) => {
    if (value >= 1000) {
        return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1).replace(".", ",")}k`;
    }
    return String(value);
};
</script>

<template>
    <ul class="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="template in templates" :key="template.id" class="flex">
            <div class="tactile-card group relative flex w-full flex-col overflow-hidden">
                <TemplateCardButton v-if="action === 'delete'" :action="action" :templateId="template.id" />

                <!-- Standardized 16:10 Image Cover Container -->
                <NuxtLink
                    :to="`/ranking/${template.id}`"
                    class="relative aspect-[16/10] w-full overflow-hidden bg-warm-950 block border-b border-warm-800/80"
                >
                    <NuxtImg
                        :src="template.cover"
                        :alt="template.name"
                        quality="75"
                        loading="lazy"
                        class="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                    <div class="absolute inset-0 bg-gradient-to-t from-[#1C1A17]/85 via-[#1C1A17]/15 to-transparent" />

                    <!-- Visibility Pill Badge (Public/Private) -->
                    <div
                        v-if="action === 'edit'"
                        class="tactile-pill absolute top-2 left-2 sm:top-2.5 sm:left-2.5 !px-2 !py-0.5 sm:!px-2.5 !text-[11px]"
                        :class="template.isPublic ? '!text-emerald-300 !border-emerald-500/40' : '!text-amber-300 !border-amber-500/40'"
                    >
                        <UIcon
                            :name="template.isPublic ? 'i-heroicons-globe-alt-20-solid' : 'i-heroicons-lock-closed-20-solid'"
                            class="h-3 w-3"
                        />
                        <span>{{ template.isPublic ? "Público" : "Privado" }}</span>
                    </div>

                    <!-- Item Count & Views Tactile Pills -->
                    <div class="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 flex items-center gap-1.5">
                        <div class="tactile-pill !px-2 !py-0.5 sm:!px-2.5 !text-[11px]">
                            <UIcon name="i-heroicons-photo-20-solid" class="h-3 w-3 text-yellow-400" />
                            <span>{{ template.items?.length || 0 }} itens</span>
                        </div>
                        <div
                            v-if="template.views && template.views > 0"
                            class="tactile-pill !px-2 !py-0.5 sm:!px-2.5 !text-[11px]"
                            :title="`${template.views} acessos`"
                        >
                            <UIcon name="i-heroicons-eye-20-solid" class="h-3 w-3 text-warm-300" />
                            <span>{{ formatCompactCount(template.views) }}</span>
                        </div>
                    </div>

                    <!-- Rankings Count Tactile Pill -->
                    <div v-if="template._count?.rankings" class="tactile-pill-brand absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 !px-2 !py-0.5 sm:!px-2.5 !text-[11px]">
                        <UIcon name="i-heroicons-sparkles-20-solid" class="h-3 w-3" />
                        <span>{{ template._count.rankings }} rankings</span>
                    </div>
                </NuxtLink>

                <!-- Card Body -->
                <div class="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                    <NuxtLink :to="`/ranking/${template.id}`" class="block">
                        <h3 class="text-sm sm:text-base font-bold text-warm-50 group-hover:text-yellow-400 transition-colors line-clamp-2 leading-snug">
                            {{ template.name }}
                        </h3>
                        <p v-if="template.description" class="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-warm-400 line-clamp-2 leading-relaxed">
                            {{ template.description }}
                        </p>
                    </NuxtLink>

                    <div class="mt-3 sm:mt-4 flex items-center justify-between gap-2 border-t border-warm-700/60 pt-2.5 sm:pt-3 text-[11px] sm:text-xs text-warm-400">
                        <div class="flex items-center gap-1.5 min-w-0">
                            <UAvatar
                                v-if="shouldShowCreator(template) && template.user?.image"
                                :src="template.user.image"
                                :alt="template.user.name || ''"
                                size="3xs"
                                class="ring-1 ring-warm-600"
                            />
                            <UIcon v-else name="i-heroicons-user-circle-20-solid" class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-warm-500 shrink-0" />
                            <span class="truncate max-w-[115px] font-medium text-warm-400">
                                {{ shouldShowCreator(template) ? template.user?.name : "Usuário anônimo" }}
                            </span>
                        </div>

                        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            <UButton
                                v-if="action === 'edit'"
                                @click.prevent.stop="emit('edit', template)"
                                label="Editar"
                                variant="ghost"
                                size="xs"
                                icon="i-heroicons-pencil-square-20-solid"
                                class="tactile-btn-secondary !py-1 !px-2 sm:!py-1.5 sm:!px-2.5 text-[11px] sm:text-xs font-semibold"
                            />
                            <NuxtLink
                                :to="`/ranking/${template.id}`"
                                class="tactile-btn-classify inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 font-bold text-[11px] sm:text-xs"
                            >
                                Classificar
                                <UIcon name="i-heroicons-arrow-right-20-solid" class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            </NuxtLink>
                        </div>
                    </div>
                </div>
            </div>
        </li>
    </ul>
</template>
