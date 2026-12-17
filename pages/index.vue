<script setup lang="ts">
const { status } = useAuth();
const isAuthenticated = computed(() => status.value === "authenticated");

const modal = ref(false);
const toggleModal = () => {
    modal.value = !modal.value;
};

provide("modal", { modal, toggleModal });

const page = ref(1);
const search = ref("");
const debouncedSearch = refDebounced(search, 400);

const { data: response, pending } = await useFetch("/api/templates", {
    query: { search: debouncedSearch, page, limit: 15 },
    watch: [debouncedSearch, page, modal]
});

const templates = computed(() => (response.value?.templates as any) || []);
const totalTemplates = computed(() => response.value?.total || 0);
const totalPages = computed(() => response.value?.totalPages || 1);

watch(debouncedSearch, () => {
    page.value = 1;
});

const handlePageChange = (newPage: number) => {
    page.value = newPage;
    window.scrollTo({ top: 0, behavior: "smooth" });
};
</script>

<template>
    <div class="content min-h-screen flex flex-col justify-between">
        <div>
            <Header />

            <main class="max-w-7xl mx-auto px-6 py-10 sm:px-10">
                <!-- Hero Section -->
                <div class="tactile-surface relative overflow-hidden rounded-3xl p-8 sm:p-12 mb-10 backdrop-blur-xl">
                    <div class="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-yellow-500/12 blur-3xl pointer-events-none" />
                    <div class="absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

                    <div class="relative z-10 max-w-3xl space-y-4">
                        <div class="tactile-pill-brand uppercase tracking-[0.06em] !px-3.5 !py-1 !text-[11px]">
                            <UIcon name="i-heroicons-sparkles-20-solid" class="h-3.5 w-3.5" />
                            <span>De Zero a Dez • Tier List Maker</span>
                        </div>

                        <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight text-warm-50 leading-[1.12]">
                            Monte e compartilhe seu ranking
                            <span class="bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
                                De Zero a Dez
                            </span>
                        </h1>

                        <p class="text-sm sm:text-base text-warm-300 leading-relaxed max-w-2xl">
                            Site inspirado nos programas
                            <a
                                class="text-yellow-400 hover:text-yellow-300 underline decoration-yellow-500/40 underline-offset-4 hover:decoration-yellow-400 font-semibold transition-colors"
                                href="https://www.youtube.com/show/VLPL-e7oyEds7288nZ59AOXzPUbvIRbT5rAj?sbp=Kgt2SHdfMlJzamFzZ0AB"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                De Zero a Dez
                            </a>
                            e
                            <a
                                class="text-yellow-400 hover:text-yellow-300 underline decoration-yellow-500/40 underline-offset-4 hover:decoration-yellow-400 font-semibold transition-colors"
                                href="https://www.youtube.com/playlist?list=PLoivxUjiVMgpsVDyx3ufgUDMV4-4Rahtt"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                De Sola a Dez
                            </a>.
                        </p>
                    </div>
                </div>

                <!-- Search & Actions Bar -->
                <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
                    <div class="relative flex-1 max-w-xl group">
                        <UInput
                            v-model="search"
                            icon="i-heroicons-magnifying-glass-20-solid"
                            size="lg"
                            color="gray"
                            variant="outline"
                            placeholder="Pesquisar por nome do template..."
                            class="w-full"
                            input-class="tactile-input tactile-search-input py-3"
                            :ui="{
                                icon: {
                                    base: 'flex-shrink-0 text-warm-400 group-focus-within:text-yellow-400 transition-colors'
                                },
                                color: {
                                    gray: {
                                        outline: 'tactile-input tactile-search-input !bg-[#211E1A] dark:!bg-[#211E1A] text-warm-100 dark:text-warm-100 placeholder-warm-500 !ring-0 dark:!ring-0 focus:!ring-0 dark:focus:!ring-0'
                                    }
                                }
                            }"
                        >
                            <template #trailing v-if="search">
                                <UButton
                                    color="gray"
                                    variant="link"
                                    icon="i-heroicons-x-mark-20-solid"
                                    :padded="false"
                                    class="text-warm-400 hover:text-warm-100"
                                    @click="search = ''"
                                />
                            </template>
                        </UInput>
                    </div>

                    <UTooltip :text="!isAuthenticated ? 'Faça login para criar um template' : ''">
                        <UButton
                            @click="modal = true"
                            class="tactile-btn-primary w-full sm:w-auto flex justify-center items-center gap-2 px-6 py-2.5 font-bold"
                            icon="i-heroicons-plus-circle-20-solid"
                            size="lg"
                            color="primary"
                            variant="solid"
                            label="Criar Novo Template"
                            :disabled="!isAuthenticated"
                        />
                    </UTooltip>
                </div>

                <!-- Templates Header Counter -->
                <div class="flex flex-wrap items-center justify-between gap-2 mb-6 pb-3.5 border-b border-warm-700/60">
                    <h2 class="text-xl font-bold text-warm-50 flex items-center gap-2.5">
                        <span class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-yellow-500/12 border border-yellow-500/25 text-yellow-400 shadow-inner">
                            <UIcon name="i-heroicons-squares-2x2-20-solid" class="w-4 h-4" />
                        </span>
                        Templates da Comunidade
                    </h2>
                    <span v-if="totalTemplates > 0" class="text-xs font-medium text-warm-400 tabular-nums">
                        Exibindo
                        <span class="text-warm-100 font-semibold">{{ templates.length }}</span>
                        de
                        <span class="text-warm-100 font-semibold">{{ totalTemplates }}</span>
                        templates
                    </span>
                </div>

                <!-- Loading / Templates List / Empty State -->
                <div v-if="pending" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 min-h-[30rem]">
                    <div
                        v-for="n in 6"
                        :key="n"
                        class="rounded-2xl bg-warm-900 border-[1.5px] border-warm-800 animate-pulse overflow-hidden flex flex-col"
                    >
                        <div class="w-full aspect-[16/10] bg-warm-800/70" />
                        <div class="p-4 space-y-2.5">
                            <div class="w-3/4 h-5 bg-warm-800/80 rounded-lg" />
                            <div class="w-1/2 h-3.5 bg-warm-800/50 rounded-lg" />
                            <div class="pt-3 mt-2 border-t border-warm-800/80 flex items-center justify-between">
                                <div class="w-24 h-4 bg-warm-800/60 rounded-full" />
                                <div class="w-20 h-7 bg-warm-800/70 rounded-lg" />
                            </div>
                        </div>
                    </div>
                </div>

                <div v-else-if="templates.length > 0">
                    <TemplatesList :templates="templates" />

                    <!-- Pagination Controls -->
                    <div v-if="totalPages > 1" class="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-warm-700/60">
                        <p class="text-xs text-warm-400 tabular-nums">
                            Página <span class="text-warm-100 font-semibold">{{ page }}</span> de <span class="text-warm-100 font-semibold">{{ totalPages }}</span>
                        </p>

                        <UPagination
                            :model-value="page"
                            @update:model-value="handlePageChange"
                            :page-count="15"
                            :total="totalTemplates"
                            :active-button="{
                                color: 'primary',
                                variant: 'solid',
                                class: 'tactile-btn-primary !font-bold'
                            }"
                            :inactive-button="{
                                color: 'gray',
                                variant: 'ghost',
                                class: 'tactile-btn-secondary'
                            }"
                            :prev-button="{
                                icon: 'i-heroicons-arrow-left-20-solid',
                                label: 'Anterior',
                                color: 'gray',
                                variant: 'ghost',
                                class: 'tactile-btn-secondary px-3.5'
                            }"
                            :next-button="{
                                icon: 'i-heroicons-arrow-right-20-solid',
                                label: 'Próxima',
                                trailing: true,
                                color: 'gray',
                                variant: 'ghost',
                                class: 'tactile-btn-secondary px-3.5'
                            }"
                            :ui="{
                                wrapper: 'flex flex-wrap items-center justify-center gap-2',
                                base: 'min-w-[38px] h-[38px] px-3 flex items-center justify-center font-semibold text-xs sm:text-sm tabular-nums',
                                rounded: 'rounded-[11px]'
                            }"
                        />
                    </div>
                </div>

                <div v-else class="tactile-surface flex flex-col items-center justify-center min-h-[25rem] text-center p-8 rounded-3xl">
                    <div class="tactile-well p-4 rounded-2xl mb-4 text-warm-400">
                        <UIcon name="i-heroicons-magnifying-glass-20-solid" class="w-10 h-10" />
                    </div>
                    <h3 class="text-lg font-bold text-warm-100 mb-1">Nenhum template encontrado</h3>
                    <p class="text-sm text-warm-400 max-w-sm mb-6 leading-relaxed">
                        Não encontramos resultados para "{{ search }}". Tente buscar por outros termos ou crie o seu próprio template!
                    </p>
                    <UButton
                        v-if="search"
                        @click="search = ''"
                        label="Limpar pesquisa"
                        variant="ghost"
                        color="gray"
                        size="md"
                        class="tactile-btn-secondary px-5 font-semibold"
                    />
                </div>

                <!-- Create Template Modal -->
                <UModal v-model="modal" :ui="{ width: 'sm:max-w-xl', rounded: 'rounded-2xl' }">
                    <TemplateForm method="POST" @close="modal = false" />
                </UModal>
            </main>
        </div>

        <footer class="mt-16 border-t border-warm-700/60 bg-warm-950/80 py-6 px-6 text-center text-xs text-warm-400">
            <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
                <p>
                    Inspirado nos programas
                    <a
                        class="text-yellow-400 hover:text-yellow-300 hover:underline underline-offset-4 font-semibold transition-colors"
                        href="https://www.youtube.com/show/VLPL-e7oyEds7288nZ59AOXzPUbvIRbT5rAj?sbp=Kgt2SHdfMlJzamFzZ0AB"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        De Zero a Dez
                    </a>,
                    <a
                        class="text-yellow-400 hover:text-yellow-300 hover:underline underline-offset-4 font-semibold transition-colors"
                        href="https://www.youtube.com/playlist?list=PLoivxUjiVMgpsVDyx3ufgUDMV4-4Rahtt"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        De Sola a Dez
                    </a>
                    e no site
                    <a
                        class="text-yellow-400 hover:text-yellow-300 hover:underline underline-offset-4 font-semibold transition-colors"
                        href="https://tiermaker.com"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Tier Maker
                    </a>
                </p>
                <p class="text-warm-400 tabular-nums">De Zero a Dez &copy; {{ new Date().getFullYear() }}</p>
            </div>
        </footer>
    </div>
</template>
