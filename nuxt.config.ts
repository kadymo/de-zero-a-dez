// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    app: {
        head: {
            htmlAttrs: { lang: "pt-BR", class: "dark" },
            title: "De Zero a Dez",
            meta: [
                {
                    property: "og:title",
                    content: "De Zero a Dez"
                },
                {
                    name: "description",
                    property: "og:description",
                    content: "Site inspirado no programa De Zero a Dez e no site Tier Maker."
                },
                {
                    name: "keywords",
                    content: "Tier Maker, De Zero a Dez"
                },
                {
                    name: "twitter:title",
                    content: "De Zero a dez"
                },
                {
                    name: "twitter:description",
                    content: "Site inspirado no programa De Zero a Dez e no site Tier Maker."
                }
            ],
            link: [
                {
                    rel: "preconnect",
                    href: "https://fonts.googleapis.com"
                },
                {
                    rel: "preconnect",
                    href: "https://fonts.gstatic.com",
                    crossorigin: ""
                },
                {
                    rel: "stylesheet",
                    href: "https://fonts.googleapis.com/css2?family=Special+Gothic+Condensed+One&display=swap"
                }
            ]
        }
    },

    css: ["~/assets/css/tactile.css"],

    devtools: { enabled: true },
    modules: [
        "@nuxt/ui",
        "@nuxt/image",
        "@nuxtjs/google-fonts",
        "@vueuse/nuxt",
        "@sidebase/nuxt-auth"
    ],

    ui: {
        icons: ["simple-icons"]
    },

    googleFonts: {
        prefetch: true,
        preconnect: true,
        preload: true,
        families: {
            "Poppins": [400, 500, 600, 700, 800, 900]
        },

    }
});
