export default defineAppConfig({
    ui: {
        primary: "yellow",
        gray: "warm",

        input: {
            base: "relative block w-full disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none tactile-input",
            rounded: "rounded-xl",
            placeholder: "placeholder-warm-500",
            color: {
                gray: {
                    outline:
                        "tactile-input !bg-[#191714] dark:!bg-[#191714] text-warm-100 dark:text-warm-100 placeholder-warm-500 !ring-0 dark:!ring-0 focus:!ring-0 dark:focus:!ring-0"
                },
                white: {
                    outline:
                        "tactile-input !bg-[#191714] dark:!bg-[#191714] text-warm-100 dark:text-warm-100 placeholder-warm-500 !ring-0 dark:!ring-0 focus:!ring-0 dark:focus:!ring-0"
                }
            },
            icon: {
                base: "flex-shrink-0 text-warm-400"
            }
        },

        formGroup: {
            label: {
                base: "block font-semibold text-warm-200 tracking-normal"
            }
        },

        button: {
            rounded: "rounded-xl",
            color: {
                red: {
                    solid: "bg-red-800 hover:bg-red-900 text-warm-50"
                }
            }
        },

        card: {
            rounded: "rounded-2xl",
            background: "bg-warm-900",
            divide: "divide-y divide-warm-700/70",
            ring: "ring-1 ring-warm-700/80",
            header: {
                padding: "px-3.5 py-3.5 sm:px-6 sm:py-5"
            },
            body: {
                padding: "px-3.5 py-4 sm:p-6"
            }
        },

        modal: {
            rounded: "rounded-2xl",
            background: "bg-warm-900",
            padding: "p-2.5 sm:p-4",
            overlay: {
                background: "bg-[#12100E]/80 backdrop-blur-sm"
            }
        },

        dropdown: {
            rounded: "rounded-2xl",
            background: "bg-warm-900",
            ring: "ring-1 ring-warm-700/90",
            shadow: "shadow-[0_14px_32px_rgba(12,10,7,0.55)]",
            divide: "divide-y divide-warm-800",
            item: {
                rounded: "rounded-xl",
                active: "bg-warm-800 text-warm-50",
                inactive: "text-warm-200",
                icon: {
                    active: "text-yellow-400",
                    inactive: "text-warm-400"
                }
            }
        },

        tooltip: {
            rounded: "rounded-lg",
            background: "bg-warm-900",
            color: "text-warm-100",
            ring: "ring-1 ring-warm-700"
        },

        notification: {
            rounded: "rounded-2xl",
            background: "bg-warm-900",
            ring: "ring-1 ring-warm-700/90",
            title: "text-sm font-semibold text-warm-50",
            description: "mt-1 text-sm leading-4 text-warm-400"
        },

        tabs: {
            list: {
                rounded: "rounded-2xl",
                background: "bg-[#181613]",
                marker: {
                    rounded: "rounded-xl"
                }
            }
        }
    }
});
