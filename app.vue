<template>
    <div class="min-h-screen bg-warm-950 text-warm-100 font-sans selection:bg-yellow-400 selection:text-ink relative">
        <!-- Warm ambient background wash -->
        <div class="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-500/[0.07] via-warm-950 to-warm-950" />
        <div class="relative z-10">
            <NuxtLoadingIndicator color="#EAB308" :height="3" />
            <NuxtPage />
            <UNotifications />
        </div>
    </div>
</template>

<style>
html {
    scroll-behavior: smooth;
    background-color: #1c1a17;
    color: #f5f2ec;
}

body {
    overflow-x: hidden;
    background-color: #1c1a17;
}

.content {
    background-color: transparent;
    background-image: url("/background.svg");
}
</style>
