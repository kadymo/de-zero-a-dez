<script setup lang="ts">
const { status } = useAuth();
const isAuthenticated = computed(() => status.value === "authenticated");

const modal = ref(false);
const toggleModal = () => {
    modal.value = !modal.value;
};

provide("modal", { modal, toggleModal });

type SortMode = "popular" | "views" | "rankings" | "recent";

const SORT_OPTIONS: Array<{ value: SortMode; label: string; shortLabel: string; icon: string }> = [
    { value: "popular", label: "Populares", shortLabel: "Populares", icon: "i-heroicons-fire-20-solid" },
    { value: "views", label: "Mais acessados", shortLabel: "Acessos", icon: "i-heroicons-eye-20-solid" },
    { value: "rankings", label: "Mais ranqueados", shortLabel: "Rankings", icon: "i-heroicons-sparkles-20-solid" },
    { value: "recent", label: "Mais recentes", shortLabel: "Recentes", icon: "i-heroicons-clock-20-solid" }
];

const VALID_SORT_MODES = new Set<SortMode>(["popular", "views", "rankings", "recent"]);

const route = useRoute();
const router = useRouter();

const savedPage = useState<number>("home_templates_page", () => 1);
const savedSearch = useState<string>("home_templates_search", () => "");
const savedSort = useState<SortMode>("home_templates_sort", () => "popular");

const parseQueryPage = (raw: unknown): number | null => {
    const num = Number.parseInt(String(raw ?? ""), 10);
    return Number.isFinite(num) && num >= 1 ? num : null;
};

const parseQuerySort = (raw: unknown): SortMode | null => {
    if (typeof raw === "string" && VALID_SORT_MODES.has(raw as SortMode)) {
        return raw as SortMode;
    }
    return null;
};

const initialQueryPage = parseQueryPage(route.query.page);
const initialQuerySearch = typeof route.query.search === "string" ? route.query.search : null;
const initialQuerySort = parseQuerySort(route.query.sort);

const page = ref<number>(initialQueryPage ?? savedPage.value ?? 1);
const search = ref<string>(initialQuerySearch ?? savedSearch.value ?? "");
const sort = ref<SortMode>(initialQuerySort ?? savedSort.value ?? "popular");
const debouncedSearch = refDebounced(search, 400);

savedPage.value = page.value;
savedSearch.value = search.value;
savedSort.value = sort.value;

const syncUrlQuery = () => {
    if (!process.client) return;
    const nextQuery: Record<string, string> = {};
    if (page.value > 1) nextQuery.page = String(page.value);
    if (debouncedSearch.value.trim()) nextQuery.search = debouncedSearch.value.trim();
    if (sort.value !== "popular") nextQuery.sort = sort.value;

    const currentPage = typeof route.query.page === "string" ? route.query.page : undefined;
    const currentSearch = typeof route.query.search === "string" ? route.query.search : undefined;
    const currentSort = typeof route.query.sort === "string" ? route.query.sort : undefined;

    if (currentPage !== nextQuery.page || currentSearch !== nextQuery.search || currentSort !== nextQuery.sort) {
        router.replace({ query: nextQuery });
    }
};

onMounted(() => {
    syncUrlQuery();
});

const { data: response, pending } = await useFetch("/api/templates", {
    query: { search: debouncedSearch, page, sort, limit: 15 },
    watch: [debouncedSearch, page, sort, modal]
});

const templates = computed(() => (response.value?.templates as any) || []);
const totalTemplates = computed(() => response.value?.total || 0);
const totalPages = computed(() => response.value?.totalPages || 1);

watch(debouncedSearch, (newVal, oldVal) => {
    savedSearch.value = newVal;
    if (newVal !== oldVal) {
        page.value = 1;
        savedPage.value = 1;
        syncUrlQuery();
    }
});

watch(page, (newPage) => {
    savedPage.value = newPage;
    syncUrlQuery();
});

watch(sort, (newSort, oldSort) => {
    savedSort.value = newSort;
    if (newSort !== oldSort) {
        page.value = 1;
        savedPage.value = 1;
        syncUrlQuery();
    }
});

watch(
    () => [route.query.page, route.query.search, route.query.sort],
    ([qPage, qSearch, qSort]) => {
        const parsedPage = parseQueryPage(qPage);
        if (parsedPage !== null && parsedPage !== page.value) {
            page.value = parsedPage;
        }
        if (typeof qSearch === "string" && qSearch !== search.value) {
            search.value = qSearch;
        }
        const parsedSort = parseQuerySort(qSort);
        if (parsedSort !== null && parsedSort !== sort.value) {
            sort.value = parsedSort;
        }
    }
);

const handleSortChange = (nextSort: SortMode) => {
    if (sort.value === nextSort) return;
    sort.value = nextSort;
};

const handlePageChange = (newPage: number) => {
    page.value = newPage;
    savedPage.value = newPage;
    window.scrollTo({ top: 0, behavior: "smooth" });
};
</script>

<template>
    <div class="content min-h-screen flex flex-col justify-between">
        <div>
            <Header />

            <main class="max-w-7xl mx-auto px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
                <!-- Hero Section -->
                <div class="tactile-surface relative overflow-hidden rounded-2xl sm:rounded-3xl p-5 sm:p-9 lg:p-12 mb-6 sm:mb-10 backdrop-blur-xl">
                    <div class="absolute -right-20 -top-20 h-48 w-48 sm:h-64 sm:w-64 rounded-full bg-yellow-500/12 blur-3xl pointer-events-none" />
                    <div class="absolute -left-20 -bottom-20 h-48 w-48 sm:h-64 sm:w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

                    <div class="relative z-10 max-w-3xl space-y-2.5 sm:space-y-4">
                        <div class="tactile-pill-brand uppercase tracking-[0.06em] !px-2.5 !py-0.5 sm:!px-3.5 sm:!py-1 !text-[10px] sm:!text-[11px]">
                            <UIcon name="i-heroicons-sparkles-20-solid" class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            <span>De Zero a Dez • Tier List Maker</span>
                        </div>

                        <h1 class="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-warm-50 leading-[1.15]">
                            Monte e compartilhe seu ranking
                            <span class="bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
                                De Zero a Dez
                            </span>
                        </h1>

                        <p class="text-xs sm:text-base text-warm-300 leading-relaxed max-w-2xl">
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
                <div class="mb-6 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
                    <div class="relative flex-1 max-w-xl group">
                        <UInput
                            v-model="search"
                            icon="i-heroicons-magnifying-glass-20-solid"
                            size="md"
                            color="gray"
                            variant="outline"
                            placeholder="Pesquisar por nome do template..."
                            class="w-full"
                            input-class="tactile-input tactile-search-input py-2.5 sm:py-3 text-sm"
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

                    <UTooltip :text="!isAuthenticated ? 'Faça login para criar um template' : ''" class="w-full sm:w-auto">
                        <UButton
                            @click="modal = true"
                            class="tactile-btn-primary w-full sm:w-auto flex justify-center items-center gap-2 px-4 py-2 sm:px-6 sm:py-2.5 text-sm font-bold"
                            icon="i-heroicons-plus-circle-20-solid"
                            size="md"
                            color="primary"
                            variant="solid"
                            label="Criar Novo Template"
                            :disabled="!isAuthenticated"
                        />
                    </UTooltip>
                </div>

                <!-- Templates Header, Sort Filter & Counter -->
                <div class="flex flex-col gap-3 mb-4 sm:mb-6 pb-3 sm:pb-3.5 border-b border-warm-700/60">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h2 class="text-base sm:text-xl font-bold text-warm-50 flex items-center gap-2">
                            <span class="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-yellow-500/12 border border-yellow-500/25 text-yellow-400 shadow-inner">
                                <UIcon name="i-heroicons-squares-2x2-20-solid" class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </span>
                            Templates da Comunidade
                        </h2>
                        <span v-if="totalTemplates > 0" class="text-[11px] sm:text-xs font-medium text-warm-400 tabular-nums">
                            Exibindo
                            <span class="text-warm-100 font-semibold">{{ templates.length }}</span>
                            de
                            <span class="text-warm-100 font-semibold">{{ totalTemplates }}</span>
                            templates
                        </span>
                    </div>

                    <!-- Tactile Sort Segmented Control -->
                    <div class="tactile-well inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl w-full sm:w-fit">
                        <button
                            v-for="option in SORT_OPTIONS"
                            :key="option.value"
                            type="button"
                            @click="handleSortChange(option.value)"
                            class="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap"
                            :class="
                                sort === option.value
                                    ? 'tactile-btn-classify !rounded-lg !font-bold'
                                    : 'text-warm-400 hover:text-warm-100 hover:bg-warm-800/60 rounded-lg'
                            "
                        >
                            <UIcon :name="option.icon" class="w-3.5 h-3.5 shrink-0" />
                            <span class="hidden sm:inline">{{ option.label }}</span>
                            <span class="sm:hidden">{{ option.shortLabel }}</span>
                        </button>
                    </div>
                </div>

                <!-- Loading / Templates List / Empty State -->
                <div v-if="pending" class="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 min-h-[24rem]">
                    <div
                        v-for="n in 6"
                        :key="n"
                        class="rounded-2xl bg-warm-900 border-[1.5px] border-warm-800 animate-pulse overflow-hidden flex flex-col"
                    >
                        <div class="w-full aspect-[16/10] bg-warm-800/70" />
                        <div class="p-3.5 sm:p-4 space-y-2.5">
                            <div class="w-3/4 h-4 sm:h-5 bg-warm-800/80 rounded-lg" />
                            <div class="w-1/2 h-3 sm:h-3.5 bg-warm-800/50 rounded-lg" />
                            <div class="pt-2.5 mt-2 border-t border-warm-800/80 flex items-center justify-between">
                                <div class="w-20 h-3.5 bg-warm-800/60 rounded-full" />
                                <div class="w-18 h-6 bg-warm-800/70 rounded-lg" />
                            </div>
                        </div>
                    </div>
                </div>

                <div v-else-if="templates.length > 0">
                    <TemplatesList :templates="templates" />

                    <!-- Pagination Controls -->
                    <div v-if="totalPages > 1" class="mt-8 sm:mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 pt-5 sm:pt-6 border-t border-warm-700/60">
                        <p class="text-[11px] sm:text-xs text-warm-400 tabular-nums">
                            Página <span class="text-warm-100 font-semibold">{{ page }}</span> de <span class="text-warm-100 font-semibold">{{ totalPages }}</span>
                        </p>

                        <UPagination
                            :model-value="page"
                            @update:model-value="handlePageChange"
                            :page-count="15"
                            :total="totalTemplates"
                            :max="5"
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
                                class: 'tactile-btn-secondary px-2.5 sm:px-3.5'
                            }"
                            :next-button="{
                                icon: 'i-heroicons-arrow-right-20-solid',
                                label: 'Próxima',
                                trailing: true,
                                color: 'gray',
                                variant: 'ghost',
                                class: 'tactile-btn-secondary px-2.5 sm:px-3.5'
                            }"
                            :ui="{
                                wrapper: 'flex flex-wrap items-center justify-center gap-1.5 sm:gap-2',
                                base: 'min-w-[32px] h-[32px] sm:min-w-[38px] sm:h-[38px] px-2 sm:px-3 flex items-center justify-center font-semibold text-xs sm:text-sm tabular-nums',
                                rounded: 'rounded-[10px] sm:rounded-[11px]'
                            }"
                        />
                    </div>
                </div>

                <div v-else class="tactile-surface flex flex-col items-center justify-center min-h-[18rem] sm:min-h-[24rem] text-center p-6 sm:p-8 rounded-2xl sm:rounded-3xl">
                    <div class="tactile-well p-3 sm:p-4 rounded-2xl mb-3 sm:mb-4 text-warm-400">
                        <UIcon name="i-heroicons-magnifying-glass-20-solid" class="w-8 h-8 sm:w-10 sm:h-10" />
                    </div>
                    <h3 class="text-base sm:text-lg font-bold text-warm-100 mb-1">Nenhum template encontrado</h3>
                    <p class="text-xs sm:text-sm text-warm-400 max-w-sm mb-5 sm:mb-6 leading-relaxed">
                        Não encontramos resultados para "{{ search }}". Tente buscar por outros termos ou crie o seu próprio template!
                    </p>
                    <UButton
                        v-if="search"
                        @click="search = ''"
                        label="Limpar pesquisa"
                        variant="ghost"
                        color="gray"
                        size="sm"
                        class="tactile-btn-secondary px-4 py-2 sm:px-5 font-semibold"
                    />
                </div>

                <!-- Create Template Modal (Horizontal on desktop, Vertical on mobile) -->
                <UModal v-model="modal" :ui="{ width: 'w-full sm:max-w-xl lg:max-w-4xl', rounded: 'rounded-2xl' }">
                    <TemplateForm method="POST" @close="modal = false" />
                </UModal>
            </main>
        </div>

        <footer class="mt-10 sm:mt-16 border-t border-warm-700/60 bg-warm-950/80 py-5 px-4 sm:py-6 sm:px-6 text-center text-[11px] sm:text-xs text-warm-400">
            <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3">
                <p class="leading-relaxed">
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
