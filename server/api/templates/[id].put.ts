import { prisma } from "@/server/lib/prisma";
import { cloudinary } from "@/server/lib/cloudinary";

export default defineEventHandler(async (event) => {
    const { id } = getRouterParams(event);
    const { name, description, isPublic, showCreator, coverUrl, filesUrls, items, itemMetadata } = await readBody(event);

    const currentTemplate = await prisma.template.findUnique({
        where: { id }
    });

    if (!currentTemplate) {
        throw createError({
            status: 404,
            statusText: "Template não encontrado"
        });
    }

    const baseItems = Array.isArray(items) ? items : currentTemplate.items;
    const finalItems = filesUrls ? [...baseItems, ...filesUrls] : baseItems;
    const isPublicBool = isPublic === 1 || isPublic === true;
    const showCreatorBool = isPublicBool ? showCreator === 1 || showCreator === true : false;

    let nextItemMetadata: Record<string, any> | undefined;
    if (itemMetadata && typeof itemMetadata === "object") {
        const validSet = new Set(finalItems);
        nextItemMetadata = {};
        for (const [url, meta] of Object.entries(itemMetadata as Record<string, any>)) {
            if (validSet.has(url) && meta && typeof meta === "object") {
                nextItemMetadata[url] = meta;
            }
        }
    }

    await prisma.template.update({
        where: { id },
        data: {
            name,
            description,
            isPublic: isPublicBool,
            showCreator: showCreatorBool,
            cover: coverUrl || currentTemplate.cover,
            items: finalItems,
            ...(nextItemMetadata !== undefined ? { itemMetadata: nextItemMetadata } : {})
        }
    });

    return { success: true };
});
