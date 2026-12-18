<script setup lang="ts">
import draggable from "vuedraggable";
import type { Modal, Upload } from "@/types";
import { isVideoUrl, validateMediaFile } from "@/utils/media";
import type { ItemCaptionData, ItemMetadataMap } from "@/utils/itemCaption";

interface ExistingItemEntry {
    id: string;
    savedUrl: string;
    originalUrl: string;
    caption: ItemCaptionData | null;
    captionedFile: File | null;
    captionedPreviewUrl: string | null;
    isDirty: boolean;
}

interface NewItemEntry {
    id: string;
    file: File;
    url: string;
    caption: ItemCaptionData | null;
    captionedFile: File | null;
    captionedPreviewUrl: string | null;
}

const props = defineProps<{
    method: "POST" | "PUT";
    template?: any;
    templateId?: string;
}>();

const emit = defineEmits(["close"]);

const router = useRouter();
const route = useRoute();
const toast = useToast();

const templateName = ref("");
const templateDescription = ref("");
const templateVisibility = ref(false);
const templateShowCreator = ref(false);
const templateCover = ref<File | null>(null);
const existingItems = ref<ExistingItemEntry[]>([]);
const newItemsList = ref<NewItemEntry[]>([]);

const modalRef = inject<Modal>("modal")?.modal;

const handleClose = () => {
    emit("close");
    if (modalRef && isRef(modalRef)) {
        modalRef.value = false;
    }
};

const isUpdate = computed(() => props.method === "PUT");
const targetTemplateId = computed(() => props.template?.id || props.templateId || (route.params.id as string));

const hydrateExistingItems = (items: string[] = [], rawMetadata?: any): ExistingItemEntry[] => {
    const metadata: ItemMetadataMap =
        rawMetadata && typeof rawMetadata === "object" ? (rawMetadata as ItemMetadataMap) : {};

    return items.map((savedUrl, index) => {
        const meta = metadata[savedUrl];
        return {
            id: `existing-${index}-${savedUrl}`,
            savedUrl,
            originalUrl: meta?.originalUrl || savedUrl,
            caption: meta?.captionText
                ? { text: meta.captionText, themeId: meta.themeId }
                : null,
            captionedFile: null,
            captionedPreviewUrl: null,
            isDirty: false
        };
    });
};

const hydrateFromTemplate = (tpl: any) => {
    templateName.value = tpl.name || "";
    templateDescription.value = tpl.description || "";
    templateVisibility.value = !!tpl.isPublic;
    templateShowCreator.value = !!(tpl.isPublic && (tpl.showCreator ?? true));
    existingItems.value = hydrateExistingItems(tpl.items || [], tpl.itemMetadata);
};

if (isUpdate.value) {
    if (props.template) {
        hydrateFromTemplate(props.template);
    } else if (targetTemplateId.value) {
        const { data: templateData } = await useFetch(`/api/templates/${targetTemplateId.value}`);

        if (templateData.value) {
            hydrateFromTemplate(templateData.value);
        }
    }
}

watch(
    () => props.template,
    (newVal) => {
        if (newVal) {
            hydrateFromTemplate(newVal);
        }
    },
    { immediate: true }
);

const handleVisibilityChange = (isPublic: boolean) => {
    templateVisibility.value = isPublic;
    templateShowCreator.value = isPublic;
};

// Cleanup blob URLs when unmounted
onBeforeUnmount(() => {
    for (const item of existingItems.value) {
        if (item.captionedPreviewUrl) URL.revokeObjectURL(item.captionedPreviewUrl);
    }
    for (const item of newItemsList.value) {
        URL.revokeObjectURL(item.url);
        if (item.captionedPreviewUrl) URL.revokeObjectURL(item.captionedPreviewUrl);
    }
});

const getExistingDisplayUrl = (item: ExistingItemEntry) => {
    if (item.captionedPreviewUrl) return item.captionedPreviewUrl;
    if (item.isDirty) return item.originalUrl;
    return item.savedUrl;
};

const getNewDisplayUrl = (item: NewItemEntry) => {
    return item.captionedPreviewUrl || item.url;
};

const isNewItemVideo = (item: NewItemEntry) => {
    return item.file.type.startsWith("video/") || isVideoUrl(item.url);
};

// Caption Editor Modal state
const captionModalOpen = ref(false);
const captionTarget = ref<{
    list: "existing" | "new";
    id: string;
    sourceUrl: string;
    initialText: string;
    initialThemeId?: string;
    hasExistingCaption: boolean;
    fileNameBase: string;
} | null>(null);

const openCaptionEditorForExisting = (item: ExistingItemEntry) => {
    if (isVideoUrl(item.originalUrl)) return;
    captionTarget.value = {
        list: "existing",
        id: item.id,
        sourceUrl: item.originalUrl,
        initialText: item.caption?.text || "",
        initialThemeId: item.caption?.themeId,
        hasExistingCaption: Boolean(item.caption),
        fileNameBase: "item"
    };
    captionModalOpen.value = true;
};

const openCaptionEditorForNew = (item: NewItemEntry) => {
    if (isNewItemVideo(item)) return;
    captionTarget.value = {
        list: "new",
        id: item.id,
        sourceUrl: item.url,
        initialText: item.caption?.text || "",
        initialThemeId: item.caption?.themeId,
        hasExistingCaption: Boolean(item.caption),
        fileNameBase: item.file.name
    };
    captionModalOpen.value = true;
};

const handleCaptionApply = (payload: { text: string; themeId: string; file: File; previewUrl: string }) => {
    const target = captionTarget.value;
    if (!target) return;

    if (target.list === "existing") {
        const entry = existingItems.value.find((i) => i.id === target.id);
        if (!entry) return;
        if (entry.captionedPreviewUrl) URL.revokeObjectURL(entry.captionedPreviewUrl);
        entry.caption = { text: payload.text, themeId: payload.themeId };
        entry.captionedFile = payload.file;
        entry.captionedPreviewUrl = payload.previewUrl;
        entry.isDirty = true;
    } else {
        const entry = newItemsList.value.find((i) => i.id === target.id);
        if (!entry) return;
        if (entry.captionedPreviewUrl) URL.revokeObjectURL(entry.captionedPreviewUrl);
        entry.caption = { text: payload.text, themeId: payload.themeId };
        entry.captionedFile = payload.file;
        entry.captionedPreviewUrl = payload.previewUrl;
    }
};

const handleCaptionRemove = () => {
    const target = captionTarget.value;
    if (!target) return;

    if (target.list === "existing") {
        const entry = existingItems.value.find((i) => i.id === target.id);
        if (!entry) return;
        if (entry.captionedPreviewUrl) URL.revokeObjectURL(entry.captionedPreviewUrl);
        entry.caption = null;
        entry.captionedFile = null;
        entry.captionedPreviewUrl = null;
        entry.isDirty = true;
    } else {
        const entry = newItemsList.value.find((i) => i.id === target.id);
        if (!entry) return;
        if (entry.captionedPreviewUrl) URL.revokeObjectURL(entry.captionedPreviewUrl);
        entry.caption = null;
        entry.captionedFile = null;
        entry.captionedPreviewUrl = null;
    }
};

const removeExistingItem = (index: number) => {
    const [removed] = existingItems.value.splice(index, 1);
    if (removed?.captionedPreviewUrl) {
        URL.revokeObjectURL(removed.captionedPreviewUrl);
    }
    toast.add({
        id: "item_removed",
        title: "Item removido.",
        description: "Clique em 'Salvar Alterações' para confirmar.",
        color: "yellow",
        timeout: 3000
    });
};

const removeNewItem = (index: number) => {
    const item = newItemsList.value[index];
    if (item) {
        URL.revokeObjectURL(item.url);
        if (item.captionedPreviewUrl) URL.revokeObjectURL(item.captionedPreviewUrl);
    }
    newItemsList.value.splice(index, 1);
};

const handleFileSelected = (e: InputEvent) => {
    const files = (e.target as HTMLInputElement).files;
    if (!files || !files.length) return;

    if ((e.target as HTMLInputElement).name === "cover") {
        templateCover.value = files[0];
    } else {
        const fileArr = Array.from(files);
        const validFiles: NewItemEntry[] = [];

        for (let i = 0; i < fileArr.length; i++) {
            const file = fileArr[i];
            const validation = validateMediaFile(file);
            if (!validation.valid) {
                toast.add({
                    id: "file_error",
                    title: "Arquivo não aceito",
                    description: validation.error,
                    color: "red",
                    timeout: 6000
                });
                continue;
            }
            validFiles.push({
                id: `${file.name}-${Date.now()}-${i}-${Math.random()}`,
                file,
                url: URL.createObjectURL(file),
                caption: null,
                captionedFile: null,
                captionedPreviewUrl: null
            });
        }

        newItemsList.value = [...newItemsList.value, ...validFiles];
    }
};

const uploadFileToCloudinary = async (file: File, resourceType: "image" | "auto" = "auto") => {
    const formData = new FormData();
    formData.append("upload_preset", "ml_default");
    formData.append("folder", "De Zero a Dez");
    formData.append("file", file);

    const upload = await $fetch<Upload>(
        `https://api.cloudinary.com/v1_1/dcxlgeobi/${resourceType}/upload`,
        {
            method: "POST",
            body: formData
        }
    );

    return upload?.secure_url;
};

const isSaving = ref(false);
const isDeleting = ref(false);

const deleteTemplate = async () => {
    if (!targetTemplateId.value || isDeleting.value || isSaving.value) return;
    isDeleting.value = true;

    try {
        await $fetch(`/api/templates/${targetTemplateId.value}`, {
            method: "DELETE"
        });

        toast.add({
            id: "success",
            title: "Template excluído com sucesso!",
            color: "green"
        });

        await refreshNuxtData();
        handleClose();
        if (route.path.includes("/profile/template/")) {
            router.push("/profile");
        }
    } catch (err: any) {
        console.error("Erro ao excluir template:", err);
        const errMsg = err?.data?.statusMessage || err?.statusMessage || "Não foi possível excluir o template.";
        toast.add({
            id: "error",
            title: "Erro ao excluir template",
            description: errMsg,
            color: "red"
        });
    } finally {
        isDeleting.value = false;
    }
};

const createTemplate = async () => {
    if (newItemsList.value.length < 10) {
        toast.add({
            id: "error",
            title: "Selecione pelo menos 10 itens.",
            description: `Você selecionou ${newItemsList.value.length} item(ns).`,
            color: "red"
        });
        return;
    }

    if (!templateCover.value) {
        toast.add({
            id: "error",
            title: "Selecione uma imagem de capa.",
            color: "red"
        });
        return;
    }

    for (const item of newItemsList.value) {
        const validation = validateMediaFile(item.file);
        if (!validation.valid) {
            toast.add({
                id: "error",
                title: "Arquivo não aceito",
                description: validation.error,
                color: "red",
                timeout: 8000
            });
            return;
        }
    }

    try {
        const coverUrl = await uploadFileToCloudinary(templateCover.value, "image");

        const filesUrls: string[] = [];
        const itemMetadata: ItemMetadataMap = {};

        for (const item of newItemsList.value) {
            const originalUrl = await uploadFileToCloudinary(item.file, "auto");
            if (!originalUrl) continue;

            if (item.captionedFile && item.caption) {
                const captionedUrl = await uploadFileToCloudinary(item.captionedFile, "image");
                if (captionedUrl) {
                    filesUrls.push(captionedUrl);
                    itemMetadata[captionedUrl] = {
                        originalUrl,
                        captionText: item.caption.text,
                        themeId: item.caption.themeId
                    };
                    continue;
                }
            }

            filesUrls.push(originalUrl);
        }

        await $fetch(`/api/templates`, {
            method: "POST",
            body: {
                name: templateName.value,
                description: templateDescription.value,
                isPublic: templateVisibility.value ? 1 : 0,
                showCreator: templateVisibility.value && templateShowCreator.value ? 1 : 0,
                coverUrl,
                filesUrls,
                itemMetadata
            }
        });

        toast.add({
            id: "success",
            title: "Template criado com sucesso!",
            color: "green"
        });

        refreshNuxtData();
        handleClose();
    } catch (err) {
        toast.add({
            id: "error",
            title: "Não foi possível criar o template.",
            description: "Tente novamente mais tarde.",
            color: "red"
        });
    }
};

const updateTemplate = async () => {
    if (!targetTemplateId.value) return;

    const totalItemsCount = existingItems.value.length + newItemsList.value.length;
    if (totalItemsCount < 10) {
        toast.add({
            id: "error",
            title: "O template precisa de no mínimo 10 itens.",
            description: `O template atualmente possui ${totalItemsCount} item(ns). Adicione mais itens.`,
            color: "red"
        });
        return;
    }

    try {
        let coverUrl;
        if (templateCover.value) {
            coverUrl = await uploadFileToCloudinary(templateCover.value, "image");
        }

        const itemMetadata: ItemMetadataMap = {};
        const resolvedExistingUrls: string[] = [];

        for (const item of existingItems.value) {
            if (item.isDirty) {
                if (item.captionedFile && item.caption) {
                    const captionedUrl = await uploadFileToCloudinary(item.captionedFile, "image");
                    if (captionedUrl) {
                        resolvedExistingUrls.push(captionedUrl);
                        itemMetadata[captionedUrl] = {
                            originalUrl: item.originalUrl,
                            captionText: item.caption.text,
                            themeId: item.caption.themeId
                        };
                        continue;
                    }
                }
                // Caption removed: revert cleanly to the original uploaded URL
                resolvedExistingUrls.push(item.originalUrl);
            } else {
                resolvedExistingUrls.push(item.savedUrl);
                if (item.caption) {
                    itemMetadata[item.savedUrl] = {
                        originalUrl: item.originalUrl,
                        captionText: item.caption.text,
                        themeId: item.caption.themeId
                    };
                }
            }
        }

        const filesUrls: string[] = [];
        if (newItemsList.value.length) {
            for (const item of newItemsList.value) {
                const validation = validateMediaFile(item.file);
                if (!validation.valid) {
                    toast.add({
                        id: "error",
                        title: "Arquivo não aceito",
                        description: validation.error,
                        color: "red",
                        timeout: 8000
                    });
                    return;
                }
            }

            for (const item of newItemsList.value) {
                const originalUrl = await uploadFileToCloudinary(item.file, "auto");
                if (!originalUrl) continue;

                if (item.captionedFile && item.caption) {
                    const captionedUrl = await uploadFileToCloudinary(item.captionedFile, "image");
                    if (captionedUrl) {
                        filesUrls.push(captionedUrl);
                        itemMetadata[captionedUrl] = {
                            originalUrl,
                            captionText: item.caption.text,
                            themeId: item.caption.themeId
                        };
                        continue;
                    }
                }

                filesUrls.push(originalUrl);
            }
        }

        await $fetch(`/api/templates/${targetTemplateId.value}`, {
            method: "PUT",
            body: {
                name: templateName.value,
                description: templateDescription.value,
                isPublic: templateVisibility.value ? 1 : 0,
                showCreator: templateVisibility.value && templateShowCreator.value ? 1 : 0,
                coverUrl,
                filesUrls,
                items: resolvedExistingUrls,
                itemMetadata
            }
        });

        toast.add({
            id: "success",
            title: "Template atualizado com sucesso!",
            color: "green"
        });

        refreshNuxtData();
        handleClose();
        if (route.path.includes("/profile/template/")) {
            router.back();
        }
    } catch (err) {
        toast.add({
            id: "error",
            title: "Não foi possível atualizar o template.",
            description: "Tente novamente mais tarde.",
            color: "red"
        });
    }
};

const handleSubmit = async () => {
    if (isSaving.value || isDeleting.value) return;
    isSaving.value = true;
    try {
        if (props.method === "POST") await createTemplate();
        else if (props.method === "PUT") await updateTemplate();
    } finally {
        isSaving.value = false;
    }
};
</script>

<template>
    <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-[0_24px_60px_rgba(12,10,7,0.65)]">
        <template #header>
            <div class="flex items-center justify-between gap-2.5 sm:gap-3">
                <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div class="tactile-well flex items-center justify-center shrink-0 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl text-yellow-400 !border-yellow-500/30">
                        <UIcon name="i-heroicons-pencil-square-20-solid" class="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div class="min-w-0">
                        <h2 class="text-base sm:text-xl font-bold text-warm-50 truncate">
                            {{ isUpdate ? "Atualizar Template" : "Novo Template" }}
                        </h2>
                        <p class="text-[11px] sm:text-xs text-warm-400 line-clamp-1">
                            {{ isUpdate ? "Altere as informações do seu template" : "Crie um novo tema de 0 a 10 para a comunidade" }}
                        </p>
                    </div>
                </div>
                <UButton
                    color="gray"
                    variant="ghost"
                    icon="i-heroicons-x-mark-20-solid"
                    class="tactile-btn-secondary !p-1.5 shrink-0"
                    @click="handleClose"
                />
            </div>
        </template>

        <form @submit.prevent="handleSubmit" class="space-y-4 sm:space-y-5">
            <!-- Horizontal 2-column layout on desktop (lg+), vertical on mobile/tablet -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
                <!-- Left Column: Name, Description & Toggles -->
                <div class="lg:col-span-5 space-y-3.5 sm:space-y-4">
                    <UFormGroup label="Nome do template" required>
                        <UInput
                            v-model="templateName"
                            size="md"
                            placeholder="Ex: Melhores Filmes de 2024"
                            icon="i-heroicons-squares-2x2-20-solid"
                            color="gray"
                            required
                        />
                    </UFormGroup>

                    <UFormGroup label="Descrição" required>
                        <UInput
                            v-model="templateDescription"
                            size="md"
                            placeholder="Resumo do que consiste este ranking..."
                            icon="i-heroicons-document-text-20-solid"
                            color="gray"
                            required
                        />
                    </UFormGroup>

                    <div class="tactile-well rounded-xl divide-y divide-warm-800/80">
                        <div class="flex items-center justify-between gap-3 p-3 sm:p-3.5">
                            <div class="space-y-0.5 min-w-0">
                                <span class="text-xs sm:text-sm font-semibold text-warm-100 block">Deixar público na comunidade?</span>
                                <span class="text-[11px] sm:text-xs text-warm-400 block leading-snug">Outros usuários poderão encontrar e classificar seu template</span>
                            </div>
                            <UToggle
                                :model-value="templateVisibility"
                                @update:model-value="handleVisibilityChange"
                                class="shrink-0"
                                on-icon="i-heroicons-eye-20-solid"
                                off-icon="i-heroicons-eye-slash-20-solid"
                            />
                        </div>

                        <div
                            class="flex items-center justify-between gap-3 p-3 sm:p-3.5 transition-opacity duration-200"
                            :class="!templateVisibility ? 'opacity-50' : 'opacity-100'"
                        >
                            <div class="space-y-0.5 min-w-0">
                                <span class="text-xs sm:text-sm font-semibold text-warm-100 block">Mostrar nome do criador?</span>
                                <span class="text-[11px] sm:text-xs text-warm-400 block leading-snug">
                                    {{ templateVisibility ? "Exibe seu nome e foto de perfil no card do template" : "Ative a opção pública acima para habilitar" }}
                                </span>
                            </div>
                            <UToggle
                                v-model="templateShowCreator"
                                :disabled="!templateVisibility"
                                class="shrink-0"
                                on-icon="i-heroicons-user-20-solid"
                                off-icon="i-heroicons-user-minus-20-solid"
                            />
                        </div>
                    </div>
                </div>

                <!-- Right Column: Cover Upload, Items Grids & Items Upload -->
                <div class="lg:col-span-7 space-y-3.5 sm:space-y-4 lg:border-l lg:border-warm-700/50 lg:pl-6">
                    <UFormGroup :label="isUpdate ? 'Nova imagem de capa (opcional)' : 'Imagem de Capa (Obrigatório)'" required>
                        <UInput
                            @change="handleFileSelected"
                            type="file"
                            name="cover"
                            accept="image/*"
                            size="md"
                            color="gray"
                            :required="!isUpdate"
                        />
                    </UFormGroup>

                    <!-- Existing Items (Draggable for Reordering, Captioning & Deletion) -->
                    <div v-if="isUpdate && existingItems.length" class="space-y-2 pt-0.5">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                            <label class="text-xs font-bold text-warm-200 flex items-center gap-1.5 tabular-nums">
                                <UIcon name="i-heroicons-bars-3-20-solid" class="text-yellow-400" />
                                Itens Cadastrados ({{ existingItems.length }})
                            </label>
                            <span class="text-[10px] sm:text-[11px] text-warm-400">Arraste para ordenar • Aa para legendar</span>
                        </div>

                        <draggable
                            v-model="existingItems"
                            item-key="id"
                            :animation="200"
                            easing="cubic-bezier(0.22, 1, 0.36, 1)"
                            filter=".no-drag, button, button *"
                            :prevent-on-filter="false"
                            :delay="150"
                            :delay-on-touch-only="true"
                            :touch-start-threshold="6"
                            ghost-class="ranking-drag-ghost"
                            chosen-class="ranking-drag-chosen"
                            tag="div"
                            class="tactile-well grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 p-2 sm:p-2.5 rounded-xl max-h-48 sm:max-h-56 overflow-y-auto"
                        >
                            <template #item="{ element: item, index }">
                                <div class="cursor-grab active:cursor-grabbing">
                                    <div class="tactile-item-cover group aspect-square bg-warm-900">
                                        <video
                                            v-if="isVideoUrl(item.originalUrl)"
                                            :src="item.originalUrl"
                                            class="block w-full h-full object-cover pointer-events-none"
                                            muted
                                            preload="metadata"
                                        />
                                        <img
                                            v-else-if="item.captionedPreviewUrl"
                                            :src="item.captionedPreviewUrl"
                                            class="block w-full h-full object-cover pointer-events-none"
                                        />
                                        <NuxtImg
                                            v-else
                                            :src="getExistingDisplayUrl(item)"
                                            class="block w-full h-full object-cover pointer-events-none"
                                            quality="75"
                                            loading="lazy"
                                        />

                                        <div
                                            v-if="isVideoUrl(item.originalUrl)"
                                            class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm"
                                        >
                                            <UIcon name="i-heroicons-play-solid" class="w-3 h-3" />
                                        </div>

                                        <button
                                            v-else
                                            type="button"
                                            @pointerdown.stop
                                            @mousedown.stop
                                            @touchstart.stop
                                            @click.prevent.stop="openCaptionEditorForExisting(item)"
                                            class="no-drag touch-manipulation absolute bottom-1 right-1 z-20 min-w-[24px] min-h-[24px] px-1.5 py-0.5 text-[10px] font-extrabold leading-tight"
                                            :class="item.caption ? 'tactile-icon-caption-active' : 'tactile-icon-caption'"
                                            :title="item.caption ? 'Editar ou remover legenda' : 'Adicionar legenda'"
                                        >
                                            Aa
                                        </button>

                                        <div class="absolute top-1 left-1 z-10 bg-warm-950/90 text-yellow-400 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums border border-warm-700/80 pointer-events-none">
                                            #{{ index + 1 }}
                                        </div>
                                        <button
                                            type="button"
                                            @pointerdown.stop
                                            @mousedown.stop
                                            @touchstart.stop
                                            @click.prevent.stop="removeExistingItem(index)"
                                            class="no-drag touch-manipulation tactile-icon-danger absolute top-1 right-1 z-20 min-w-[24px] min-h-[24px] p-1"
                                            title="Remover este item"
                                        >
                                            <UIcon name="i-heroicons-trash-20-solid" class="w-3.5 h-3.5 pointer-events-none" />
                                        </button>
                                    </div>
                                </div>
                            </template>
                        </draggable>
                    </div>

                    <!-- New Items Preview (Draggable for Reordering, Captioning & Deletion) -->
                    <div v-if="newItemsList.length" class="space-y-2 pt-0.5">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                            <label class="text-xs font-bold text-warm-200 flex items-center gap-1.5 tabular-nums">
                                <UIcon name="i-heroicons-bars-3-20-solid" class="text-yellow-400" />
                                Novos Itens Selecionados ({{ newItemsList.length }})
                            </label>
                            <span class="text-[10px] sm:text-[11px] text-warm-400">Arraste para ordenar • Aa para legendar</span>
                        </div>

                        <draggable
                            v-model="newItemsList"
                            item-key="id"
                            :animation="200"
                            easing="cubic-bezier(0.22, 1, 0.36, 1)"
                            filter=".no-drag, button, button *"
                            :prevent-on-filter="false"
                            :delay="150"
                            :delay-on-touch-only="true"
                            :touch-start-threshold="6"
                            ghost-class="ranking-drag-ghost"
                            chosen-class="ranking-drag-chosen"
                            tag="div"
                            class="tactile-well grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 p-2 sm:p-2.5 rounded-xl max-h-48 sm:max-h-56 overflow-y-auto"
                        >
                            <template #item="{ element: item, index }">
                                <div class="cursor-grab active:cursor-grabbing">
                                    <div class="tactile-item-cover group aspect-square bg-warm-900">
                                        <video
                                            v-if="isNewItemVideo(item)"
                                            :src="item.url"
                                            class="block w-full h-full object-cover pointer-events-none"
                                            muted
                                            preload="metadata"
                                        />
                                        <img
                                            v-else
                                            :src="getNewDisplayUrl(item)"
                                            class="block w-full h-full object-cover pointer-events-none"
                                        />

                                        <div
                                            v-if="isNewItemVideo(item)"
                                            class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm"
                                        >
                                            <UIcon name="i-heroicons-play-solid" class="w-3 h-3" />
                                        </div>

                                        <button
                                            v-else
                                            type="button"
                                            @pointerdown.stop
                                            @mousedown.stop
                                            @touchstart.stop
                                            @click.prevent.stop="openCaptionEditorForNew(item)"
                                            class="no-drag touch-manipulation absolute bottom-1 right-1 z-20 min-w-[24px] min-h-[24px] px-1.5 py-0.5 text-[10px] font-extrabold leading-tight"
                                            :class="item.caption ? 'tactile-icon-caption-active' : 'tactile-icon-caption'"
                                            :title="item.caption ? 'Editar ou remover legenda' : 'Adicionar legenda'"
                                        >
                                            Aa
                                        </button>

                                        <div class="absolute top-1 left-1 z-10 bg-warm-950/90 text-yellow-400 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums border border-warm-700/80 pointer-events-none">
                                            #{{ (isUpdate ? existingItems.length : 0) + index + 1 }}
                                        </div>
                                        <button
                                            type="button"
                                            @pointerdown.stop
                                            @mousedown.stop
                                            @touchstart.stop
                                            @click.prevent.stop="removeNewItem(index)"
                                            class="no-drag touch-manipulation tactile-icon-danger absolute top-1 right-1 z-20 min-w-[24px] min-h-[24px] p-1"
                                            title="Remover este item"
                                        >
                                            <UIcon name="i-heroicons-trash-20-solid" class="w-3.5 h-3.5 pointer-events-none" />
                                        </button>
                                    </div>
                                </div>
                            </template>
                        </draggable>
                    </div>

                    <UFormGroup
                        :label="isUpdate ? 'Adicionar novos itens (imagens e vídeos)' : 'Itens do Template (Fotos e Vídeos, no mínimo 10 itens)'"
                        :required="!isUpdate && !newItemsList.length"
                    >
                        <UInput
                            @change="handleFileSelected"
                            type="file"
                            name="items"
                            accept="image/*,video/*"
                            size="md"
                            color="gray"
                            multiple
                            :required="!isUpdate && !newItemsList.length"
                        />
                        <p class="mt-1.5 text-[11px] sm:text-xs text-warm-400">Formato aceito: Fotos (PNG, JPG - máx 1MB) e Vídeos (MP4, WEBM - máx 10MB).</p>
                    </UFormGroup>
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-end gap-2 sm:gap-3 pt-3.5 sm:pt-4 border-t border-warm-700/60">
                <UButton
                    v-if="isUpdate"
                    @click.prevent.stop="deleteTemplate"
                    type="button"
                    size="sm"
                    color="red"
                    variant="ghost"
                    class="tactile-btn-danger px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                    :loading="isDeleting"
                    :disabled="isSaving"
                    icon="i-heroicons-trash-20-solid"
                >
                    Excluir
                </UButton>

                <UButton
                    v-if="isUpdate && targetTemplateId"
                    :to="`/ranking/${targetTemplateId}`"
                    type="button"
                    size="sm"
                    color="gray"
                    variant="ghost"
                    class="tactile-btn-secondary px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold"
                    icon="i-heroicons-arrow-top-right-on-square-20-solid"
                >
                    Classificar
                </UButton>

                <UButton
                    type="submit"
                    size="sm"
                    color="primary"
                    class="tactile-btn-primary font-bold px-4 py-1.5 sm:px-6 sm:py-2 text-xs sm:text-sm"
                    :loading="isSaving"
                    :disabled="isDeleting"
                >
                    {{ isUpdate ? "Salvar Alterações" : "Criar Template" }}
                </UButton>
            </div>
        </form>

        <ItemCaptionModal
            v-model="captionModalOpen"
            :source-url="captionTarget?.sourceUrl || ''"
            :initial-text="captionTarget?.initialText"
            :initial-theme-id="captionTarget?.initialThemeId"
            :has-existing-caption="captionTarget?.hasExistingCaption"
            :file-name-base="captionTarget?.fileNameBase"
            @apply="handleCaptionApply"
            @remove="handleCaptionRemove"
        />
    </UCard>
</template>
