<script setup lang="ts">
import draggable from "vuedraggable";
import type { Modal, Upload } from "@/types";
import { isVideoUrl, validateMediaFile } from "@/utils/media";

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
const existingItems = ref<string[]>([]);
const newItemsList = ref<{ id: string; file: File; url: string }[]>([]);

const modalRef = inject<Modal>("modal")?.modal;

const handleClose = () => {
    emit("close");
    if (modalRef && isRef(modalRef)) {
        modalRef.value = false;
    }
};

const isUpdate = computed(() => props.method === "PUT");
const targetTemplateId = computed(() => props.template?.id || props.templateId || (route.params.id as string));

if (isUpdate.value) {
    if (props.template) {
        templateName.value = props.template.name || "";
        templateDescription.value = props.template.description || "";
        templateVisibility.value = !!props.template.isPublic;
        templateShowCreator.value = !!(props.template.isPublic && (props.template.showCreator ?? true));
        existingItems.value = [...(props.template.items || [])];
    } else if (targetTemplateId.value) {
        const { data: templateData } = await useFetch(`/api/templates/${targetTemplateId.value}`);

        if (templateData.value) {
            templateName.value = templateData.value.name;
            templateDescription.value = templateData.value.description;
            templateVisibility.value = !!templateData.value.isPublic;
            templateShowCreator.value = !!(templateData.value.isPublic && ((templateData.value as any).showCreator ?? true));
            existingItems.value = [...(templateData.value.items || [])];
        }
    }
}

watch(() => props.template, (newVal) => {
    if (newVal) {
        templateName.value = newVal.name || "";
        templateDescription.value = newVal.description || "";
        templateVisibility.value = !!newVal.isPublic;
        templateShowCreator.value = !!(newVal.isPublic && (newVal.showCreator ?? true));
        existingItems.value = [...(newVal.items || [])];
    }
}, { immediate: true });

watch(templateVisibility, (isPublic) => {
    if (!isPublic) {
        templateShowCreator.value = false;
    }
});

const removeExistingItem = (index: number) => {
    existingItems.value.splice(index, 1);
    toast.add({
        id: "item_removed",
        title: "Item removido.",
        description: "Clique em 'Salvar Alterações' para confirmar.",
        color: "yellow",
        timeout: 3000
    });
};

const removeNewItem = (index: number) => {
    URL.revokeObjectURL(newItemsList.value[index].url);
    newItemsList.value.splice(index, 1);
};

const handleFileSelected = (e: InputEvent) => {
    const files = (e.target as HTMLInputElement).files;
    if (!files || !files.length) return;

    if ((e.target as HTMLInputElement).name === "cover") {
        templateCover.value = files[0];
    } else {
        const fileArr = Array.from(files);
        const validFiles: { id: string; file: File; url: string }[] = [];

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
                url: URL.createObjectURL(file)
            });
        }

        newItemsList.value = [...newItemsList.value, ...validFiles];
    }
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
        const formData = new FormData();
        formData.append("upload_preset", "ml_default");
        formData.append("folder", "De Zero a Dez");
        formData.append("file", templateCover.value);

        const coverUpload = await $fetch<Upload>(
            "https://api.cloudinary.com/v1_1/dcxlgeobi/image/upload",
            {
                method: "POST",
                body: formData
            }
        );

        const filesUrls: string[] = [];
        for (let i = 0; i < newItemsList.value.length; i++) {
            const itemFormData = new FormData();
            itemFormData.append("upload_preset", "ml_default");
            itemFormData.append("folder", "De Zero a Dez");
            itemFormData.append("file", newItemsList.value[i].file);

            const fileUpload = await $fetch<Upload>(
                "https://api.cloudinary.com/v1_1/dcxlgeobi/auto/upload",
                {
                    method: "POST",
                    body: itemFormData
                }
            );

            if (fileUpload?.secure_url) {
                filesUrls.push(fileUpload.secure_url);
            }
        }

        await $fetch(`/api/templates`, {
            method: "POST",
            body: {
                name: templateName.value,
                description: templateDescription.value,
                isPublic: templateVisibility.value ? 1 : 0,
                showCreator: templateVisibility.value && templateShowCreator.value ? 1 : 0,
                coverUrl: coverUpload?.secure_url,
                filesUrls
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
            const formData = new FormData();
            formData.append("upload_preset", "ml_default");
            formData.append("folder", "De Zero a Dez");
            formData.append("file", templateCover.value);

            const coverUpload = await $fetch<Upload>(
                "https://api.cloudinary.com/v1_1/dcxlgeobi/image/upload",
                {
                    method: "POST",
                    body: formData
                }
            );

            coverUrl = coverUpload?.secure_url;
        }

        let filesUrls: string[] = [];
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

            for (let i = 0; i < newItemsList.value.length; i++) {
                const itemFormData = new FormData();
                itemFormData.append("upload_preset", "ml_default");
                itemFormData.append("folder", "De Zero a Dez");
                itemFormData.append("file", newItemsList.value[i].file);

                const fileUpload = await $fetch<Upload>(
                    "https://api.cloudinary.com/v1_1/dcxlgeobi/auto/upload",
                    {
                        method: "POST",
                        body: itemFormData
                    }
                );

                if (fileUpload?.secure_url) {
                    filesUrls.push(fileUpload.secure_url);
                }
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
                items: existingItems.value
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
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <div class="tactile-well flex items-center justify-center shrink-0 p-2.5 rounded-2xl text-yellow-400 !border-yellow-500/30">
                        <UIcon name="i-heroicons-pencil-square-20-solid" class="w-6 h-6" />
                    </div>
                    <div>
                        <h2 class="text-xl font-bold text-warm-50">
                            {{ isUpdate ? "Atualizar Template" : "Novo Template" }}
                        </h2>
                        <p class="text-xs text-warm-400">
                            {{ isUpdate ? "Altere as informações do seu template" : "Crie um novo tema de 0 a 10 para a comunidade" }}
                        </p>
                    </div>
                </div>
                <UButton
                    color="gray"
                    variant="ghost"
                    icon="i-heroicons-x-mark-20-solid"
                    class="tactile-btn-secondary !p-1.5"
                    @click="handleClose"
                />
            </div>
        </template>

        <form @submit.prevent="handleSubmit" class="space-y-4">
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
                <div class="flex items-center justify-between p-3.5">
                    <div class="space-y-0.5 pr-3">
                        <span class="text-sm font-semibold text-warm-100 block">Deixar público na comunidade?</span>
                        <span class="text-xs text-warm-400 block">Outros usuários poderão encontrar e classificar seu template</span>
                    </div>
                    <UToggle
                        v-model="templateVisibility"
                        on-icon="i-heroicons-eye-20-solid"
                        off-icon="i-heroicons-eye-slash-20-solid"
                    />
                </div>

                <div
                    class="flex items-center justify-between p-3.5 transition-opacity duration-200"
                    :class="!templateVisibility ? 'opacity-50' : 'opacity-100'"
                >
                    <div class="space-y-0.5 pr-3">
                        <span class="text-sm font-semibold text-warm-100 block">Mostrar nome do criador?</span>
                        <span class="text-xs text-warm-400 block">
                            {{ templateVisibility ? "Exibe seu nome e foto de perfil no card do template" : "Ative a opção pública acima para habilitar" }}
                        </span>
                    </div>
                    <UToggle
                        v-model="templateShowCreator"
                        :disabled="!templateVisibility"
                        on-icon="i-heroicons-user-20-solid"
                        off-icon="i-heroicons-user-minus-20-solid"
                    />
                </div>
            </div>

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

            <!-- Existing Items (Draggable for Reordering & Deletion) -->
            <div v-if="isUpdate && existingItems.length" class="space-y-2 pt-1 pb-1">
                <div class="flex items-center justify-between">
                    <label class="text-xs font-bold text-warm-200 flex items-center gap-1.5 tabular-nums">
                        <UIcon name="i-heroicons-bars-3-20-solid" class="text-yellow-400" />
                        Itens Cadastrados ({{ existingItems.length }})
                    </label>
                    <span class="text-[11px] text-warm-400">Arraste para reorganizar a ordem</span>
                </div>

                <draggable
                    v-model="existingItems"
                    item-key="url"
                    :animation="200"
                    easing="cubic-bezier(0.22, 1, 0.36, 1)"
                    ghost-class="ranking-drag-ghost"
                    chosen-class="ranking-drag-chosen"
                    tag="div"
                    class="tactile-well grid grid-cols-4 sm:grid-cols-5 gap-2 p-2.5 rounded-xl max-h-52 overflow-y-auto"
                >
                    <template #item="{ element: itemUrl, index }">
                        <div class="cursor-grab active:cursor-grabbing">
                            <div class="tactile-item-cover group aspect-square bg-warm-900">
                                <video v-if="isVideoUrl(itemUrl)" :src="itemUrl" class="block w-full h-full object-cover pointer-events-none" muted preload="metadata" />
                                <NuxtImg v-else :src="itemUrl" class="block w-full h-full object-cover pointer-events-none" quality="70" loading="lazy" />

                                <div v-if="isVideoUrl(itemUrl)" class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm">
                                    <UIcon name="i-heroicons-play-solid" class="w-3 h-3" />
                                </div>

                                <div class="absolute top-1 left-1 z-10 bg-warm-950/90 text-yellow-400 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums border border-warm-700/80 pointer-events-none">
                                    #{{ index + 1 }}
                                </div>
                                <button
                                    type="button"
                                    @click.stop="removeExistingItem(index)"
                                    class="absolute top-1 right-1 z-10 bg-[#3c2220]/95 hover:bg-[#522a27] text-red-300 p-1 rounded-md transition-colors border border-red-500/35 shadow-md"
                                    title="Remover este item"
                                >
                                    <UIcon name="i-heroicons-trash-20-solid" class="w-3.5 h-3.5 text-red-400" />
                                </button>
                            </div>
                        </div>
                    </template>
                </draggable>
            </div>

            <!-- New Items Preview (Draggable for Reordering & Deletion) -->
            <div v-if="newItemsList.length" class="space-y-2 pt-1 pb-1">
                <div class="flex items-center justify-between">
                    <label class="text-xs font-bold text-warm-200 flex items-center gap-1.5 tabular-nums">
                        <UIcon name="i-heroicons-bars-3-20-solid" class="text-yellow-400" />
                        Novos Itens Selecionados ({{ newItemsList.length }})
                    </label>
                    <span class="text-[11px] text-warm-400">Arraste para reorganizar antes de salvar</span>
                </div>

                <draggable
                    v-model="newItemsList"
                    item-key="id"
                    :animation="200"
                    easing="cubic-bezier(0.22, 1, 0.36, 1)"
                    ghost-class="ranking-drag-ghost"
                    chosen-class="ranking-drag-chosen"
                    tag="div"
                    class="tactile-well grid grid-cols-4 sm:grid-cols-5 gap-2 p-2.5 rounded-xl max-h-52 overflow-y-auto"
                >
                    <template #item="{ element: item, index }">
                        <div class="cursor-grab active:cursor-grabbing">
                            <div class="tactile-item-cover group aspect-square bg-warm-900">
                                <video v-if="item.file.type.startsWith('video/') || isVideoUrl(item.url)" :src="item.url" class="block w-full h-full object-cover pointer-events-none" muted preload="metadata" />
                                <img v-else :src="item.url" class="block w-full h-full object-cover pointer-events-none" />

                                <div v-if="item.file.type.startsWith('video/') || isVideoUrl(item.url)" class="absolute bottom-1 right-1 z-10 bg-yellow-400 text-ink p-1 rounded-md border border-yellow-600/50 pointer-events-none shadow-sm">
                                    <UIcon name="i-heroicons-play-solid" class="w-3 h-3" />
                                </div>

                                <div class="absolute top-1 left-1 z-10 bg-warm-950/90 text-yellow-400 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums border border-warm-700/80 pointer-events-none">
                                    #{{ (isUpdate ? existingItems.length : 0) + index + 1 }}
                                </div>
                                <button
                                    type="button"
                                    @click.stop="removeNewItem(index)"
                                    class="absolute top-1 right-1 z-10 bg-[#3c2220]/95 hover:bg-[#522a27] text-red-300 p-1 rounded-md transition-colors border border-red-500/35 shadow-md"
                                    title="Remover este item"
                                >
                                    <UIcon name="i-heroicons-trash-20-solid" class="w-3.5 h-3.5 text-red-400" />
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
                <p class="mt-1.5 text-xs text-warm-400">Formato aceito: Fotos (PNG, JPG - máx 1MB) e Vídeos (MP4, WEBM - máx 10MB).</p>
            </UFormGroup>

            <div class="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-warm-700/60">
                <UButton
                    v-if="isUpdate"
                    @click.prevent.stop="deleteTemplate"
                    type="button"
                    size="md"
                    color="red"
                    variant="ghost"
                    class="tactile-btn-danger px-4 font-semibold"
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
                    size="md"
                    color="gray"
                    variant="ghost"
                    class="tactile-btn-secondary px-4 font-semibold"
                    icon="i-heroicons-arrow-top-right-on-square-20-solid"
                >
                    Classificar
                </UButton>

                <UButton
                    type="submit"
                    size="md"
                    color="primary"
                    class="tactile-btn-primary font-bold px-6"
                    :loading="isSaving"
                    :disabled="isDeleting"
                >
                    {{ isUpdate ? "Salvar Alterações" : "Criar Template" }}
                </UButton>
            </div>
        </form>
    </UCard>
</template>



