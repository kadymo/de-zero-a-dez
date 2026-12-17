import { prisma } from "@/server/lib/prisma";
import { cloudinary } from "@/server/lib/cloudinary";

export default defineEventHandler(async (event) => {
    const { id } = getRouterParams(event);
    const { name, description, isPublic, showCreator, coverUrl, filesUrls, items } = await readBody(event);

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

    await prisma.template.update({
        where: { id },
        data: {
            name,
            description,
            isPublic: isPublicBool,
            showCreator: showCreatorBool,
            cover: coverUrl || currentTemplate.cover,
            items: finalItems
        }
    });

    return { success: true };
});
