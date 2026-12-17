<script setup lang="ts">
const { action, templateId } = defineProps<{
    action: "edit" | "delete";
    templateId: string;
}>();

const toast = useToast();

const modal = ref(false);
const isDeleting = ref(false);

const deleteRanking = async () => {
    isDeleting.value = true;

    const { error } = await useFetch(`/api/user/rankings/${templateId}`, {
        method: "DELETE"
    });

    if (error.value) {
        toast.add({
            id: "error",
            title: "Não foi possível excluir o ranking.",
            description: "Tente novamente mais tarde.",
            color: "red"
        });

        isDeleting.value = false;
        return;
    }

    isDeleting.value = false;
    modal.value = false;
    refreshNuxtData();
    toast.add({
        id: "success",
        title: "Ranking excluído com sucesso!",
        color: "green"
    });
};

const handleClick = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    modal.value = true;
};
</script>

<template>
    <div v-if="action === 'delete'">
        <UButton
            @click="handleClick"
            icon="i-heroicons-trash-20-solid"
            variant="ghost"
            size="sm"
            color="red"
            class="tactile-btn-danger absolute right-3 top-3 z-20 !p-2 backdrop-blur-md"
        />

        <UModal v-model="modal">
            <UCard class="bg-warm-900 border-[1.5px] border-warm-700/80 shadow-2xl">
                <template #header>
                    <div class="flex items-center gap-3">
                        <div class="flex items-center justify-center shrink-0 p-2.5 rounded-xl bg-red-500/12 text-red-400 border-[1.5px] border-red-500/25 shadow-inner">
                            <UIcon name="i-heroicons-exclamation-triangle-20-solid" class="w-5 h-5" />
                        </div>
                        <div>
                            <h3 class="text-lg font-bold text-warm-50">Excluir ranking</h3>
                            <p class="text-xs text-warm-400">Esta ação não pode ser desfeita.</p>
                        </div>
                    </div>
                </template>

                <p class="text-warm-300 text-sm mb-5 leading-relaxed">
                    Tem certeza que deseja excluir este ranking da sua lista de salvos?
                </p>

                <div class="flex gap-3 justify-end">
                    <UButton
                        @click="modal = false"
                        label="Cancelar"
                        variant="ghost"
                        color="gray"
                        size="md"
                        class="tactile-btn-secondary px-4 font-semibold"
                    />
                    <UButton
                        @click="deleteRanking"
                        :loading="isDeleting"
                        label="Excluir Ranking"
                        size="md"
                        color="red"
                        class="tactile-btn-danger-solid px-4 font-bold"
                    />
                </div>
            </UCard>
        </UModal>
    </div>
</template>
