<script setup lang="ts">
definePageMeta({
    name: "template"
});

const router = useRouter();

const modal = ref(true);
const toggleModal = () => {
    modal.value = !modal.value;
};

provide("modal", { modal, toggleModal });
</script>

<template>
    <UModal @close="router.back()" v-model="modal" :ui="{ width: 'sm:max-w-xl', rounded: 'rounded-2xl' }">
        <TemplateForm method="PUT" />
    </UModal>
</template>
