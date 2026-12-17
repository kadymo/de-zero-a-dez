<script setup lang="ts">
const { data, signOut } = useAuth();

definePageMeta({
    middleware: "auth"
});

const router = useRouter();
const toast = useToast();

const items = computed(() => [
    { key: "templates", label: "Meus templates", icon: "i-heroicons-squares-2x2-20-solid", count: templates.value?.length || 0 },
    { key: "rankings", label: "Meus rankings", icon: "i-heroicons-bookmark-20-solid", count: rankings.value?.length || 0 }
]);

const { data: templates, error: templatesError } = await useFetch("/api/user/templates", {
    watch: [router.currentRoute]
});

const { data: rankings, error: rankingsError } = await useFetch("/api/user/rankings/templates");

if (templatesError.value) {
    toast.add({
        id: "error",
        title: "Não foi possível recuperar os seus templates.",
        description: "Tente novamente mais tarde.",
        color: "red"
    });
}

if (rankingsError.value) {
    toast.add({
        id: "error",
        title: "Não foi possível recuperar os seus rankings.",
        description: "Tente novamente mais tarde.",
        color: "red"
    });
}

const modal = ref(false);
const toggleModal = () => { modal.value = !modal.value; };
provide("modal", { modal, toggleModal });

const editModal = ref(false);
const editingTemplate = ref<any>(null);

const handleEditTemplate = (template: any) => {
    editingTemplate.value = template;
    editModal.value = true;
};
</script>

<template>
    <div class="content min-h-screen flex flex-col justify-between">
        <div>
            <Header />

            <main class="max-w-7xl mx-auto px-6 py-10 sm:px-10 space-y-8">
                <!-- Navigation Back & Title -->
                <div class="flex items-center justify-between gap-3">
                    <UButton
                        to="/"
                        label="Voltar para a home"
                        variant="ghost"
                        color="gray"
                        size="md"
                        icon="i-heroicons-arrow-left-20-solid"
                        class="tactile-btn-secondary px-4 font-semibold"
                    />

                    <UButton
                        @click="modal = true"
                        label="Novo Template"
                        variant="solid"
                        color="primary"
                        size="md"
                        icon="i-heroicons-plus-20-solid"
                        class="tactile-btn-primary px-5 font-bold"
                    />
                </div>

                <!-- User Profile Header Card -->
                <div class="tactile-surface relative overflow-hidden rounded-3xl p-6 sm:p-10 backdrop-blur-xl flex flex-col md:flex-row items-center gap-8">
                    <div class="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-yellow-500/12 blur-3xl pointer-events-none" />

                    <div class="relative">
                        <NuxtImg
                            :src="data?.user?.image || undefined"
                            alt="Foto de perfil"
                            quality="80"
                            class="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover ring-4 ring-yellow-500/35 shadow-[0_10px_28px_rgba(14,11,8,0.45)]"
                        />
                    </div>

                    <div class="text-center md:text-start flex-1 space-y-3">
                        <div class="tactile-pill-brand">
                            <UIcon name="i-heroicons-user-20-solid" class="h-3.5 w-3.5" />
                            <span>Perfil Criador</span>
                        </div>

                        <h1 class="text-3xl sm:text-4xl font-black text-warm-50 tracking-tight">
                            {{ data?.user?.name }}
                        </h1>

                        <p class="text-sm text-warm-400 font-medium">
                            {{ data?.user?.email }}
                        </p>

                        <!-- Stats Row -->
                        <div class="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
                            <div class="tactile-well inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs text-warm-300 tabular-nums">
                                <span class="font-extrabold text-sm text-yellow-400">{{ templates?.length || 0 }}</span>
                                <span>templates criados</span>
                            </div>
                            <div class="tactile-well inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs text-warm-300 tabular-nums">
                                <span class="font-extrabold text-sm text-yellow-400">{{ rankings?.length || 0 }}</span>
                                <span>rankings salvos</span>
                            </div>
                        </div>
                    </div>

                    <div class="self-center md:self-start">
                        <UButton
                            @click="signOut({ callbackUrl: '/' })"
                            label="Sair da Conta"
                            size="sm"
                            variant="ghost"
                            color="red"
                            icon="i-heroicons-arrow-left-on-rectangle-20-solid"
                            class="tactile-btn-danger px-4 py-2 font-semibold"
                        />
                    </div>
                </div>

                <!-- Tabs Content Section -->
                <div class="space-y-6">
                    <UTabs
                        :items="items"
                        :ui="{
                            list: {
                                base: 'tactile-well relative flex gap-2 p-1.5 rounded-2xl w-full sm:w-auto',
                                background: 'bg-[#181613] dark:bg-[#181613]',
                                height: 'h-auto',
                                marker: {
                                    wrapper: 'absolute top-[6px] left-[6px] duration-200 ease-out focus:outline-none',
                                    base: 'w-full h-full',
                                    background: 'bg-yellow-500 dark:bg-yellow-500 border-[1.5px] border-[#b88706]',
                                    rounded: 'rounded-xl',
                                    shadow: 'shadow-[inset_0_1.5px_0_rgba(255,255,255,0.42),inset_0_-2.5px_0_rgba(133,92,4,0.52)]'
                                },
                                tab: {
                                    active: 'text-ink dark:text-ink font-bold',
                                    inactive: 'text-warm-400 dark:text-warm-400 hover:text-warm-100 dark:hover:text-warm-100',
                                    height: 'h-10',
                                    rounded: 'rounded-xl'
                                }
                            }
                        }"
                    >
                        <template #default="{ item, selected }">
                            <div class="flex items-center gap-2 px-3 py-1">
                                <UIcon :name="item.icon" class="h-4 w-4" />
                                <span class="font-semibold text-sm">{{ item.label }}</span>
                                <span
                                    class="ml-1 text-xs px-2 py-0.5 rounded-full font-bold tabular-nums border"
                                    :class="selected ? 'bg-ink/15 text-ink border-ink/20' : 'bg-warm-800 text-warm-300 border-warm-700/80'"
                                >
                                    {{ item.count }}
                                </span>
                            </div>
                        </template>

                        <template #item="{ item }">
                            <div class="mt-6">
                                <div v-if="item.key === 'templates'">
                                    <TemplatesList
                                        v-if="templates?.length"
                                        :templates="templates"
                                        action="edit"
                                        @edit="handleEditTemplate"
                                    />
                                    <div
                                        v-else
                                        class="tactile-surface flex flex-col items-center justify-center p-12 text-center rounded-3xl"
                                    >
                                        <div class="tactile-well p-4 rounded-2xl mb-4 text-warm-400">
                                            <UIcon name="i-heroicons-document-plus-20-solid" class="w-10 h-10" />
                                        </div>
                                        <h3 class="text-base font-bold text-warm-100">Você ainda não criou nenhum template</h3>
                                        <p class="text-xs text-warm-400 max-w-sm mt-1.5 mb-5 leading-relaxed">
                                            Crie um novo tema para a comunidade ranquear seus itens favoritos!
                                        </p>
                                        <UButton
                                            @click="modal = true"
                                            label="Criar Meu Primeiro Template"
                                            color="primary"
                                            size="sm"
                                            class="tactile-btn-primary px-5 py-2 font-bold"
                                        />
                                    </div>
                                </div>

                                <div v-if="item.key === 'rankings'">
                                    <TemplatesList
                                        v-if="rankings?.length"
                                        :templates="rankings"
                                        action="delete"
                                    />
                                    <div
                                        v-else
                                        class="tactile-surface flex flex-col items-center justify-center p-12 text-center rounded-3xl"
                                    >
                                        <div class="tactile-well p-4 rounded-2xl mb-4 text-warm-400">
                                            <UIcon name="i-heroicons-bookmark-slash-20-solid" class="w-10 h-10" />
                                        </div>
                                        <h3 class="text-base font-bold text-warm-100">Você ainda não salvou nenhum ranking</h3>
                                        <p class="text-xs text-warm-400 max-w-sm mt-1.5 mb-5 leading-relaxed">
                                            Explore os templates na home e salve seus rankings personalizados.
                                        </p>
                                        <UButton
                                            to="/"
                                            label="Explorar Templates"
                                            color="gray"
                                            variant="ghost"
                                            size="sm"
                                            class="tactile-btn-secondary px-5 py-2 font-semibold"
                                        />
                                    </div>
                                </div>
                            </div>
                        </template>
                    </UTabs>
                </div>

                <!-- Create Template Modal -->
                <UModal v-model="modal" :ui="{ width: 'sm:max-w-xl', rounded: 'rounded-2xl' }">
                    <TemplateForm method="POST" @close="modal = false" />
                </UModal>

                <!-- Edit Template Modal -->
                <UModal v-model="editModal" :ui="{ width: 'sm:max-w-xl', rounded: 'rounded-2xl' }">
                    <TemplateForm v-if="editingTemplate" method="PUT" :template="editingTemplate" @close="editModal = false" />
                </UModal>

                <!-- Child route placeholder for direct URL access -->
                <NuxtPage />
            </main>
        </div>
    </div>
</template>
