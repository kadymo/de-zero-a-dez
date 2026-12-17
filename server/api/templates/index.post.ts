import { getServerSession } from "#auth";
import { prisma } from "@/server/lib/prisma";

export default defineEventHandler(async (event) => {
    const { name, description, isPublic, showCreator, coverUrl, filesUrls, itemMetadata } = await readBody(event);

    const session = await getServerSession(event);

    if (!session) {
        throw createError({
            status: 400
        });
    }

    const user = await prisma.user.findFirst({
        where: {
            email: session?.user?.email
        }
    });

    const isPublicBool = isPublic === 1 || isPublic === true;
    const showCreatorBool = isPublicBool ? showCreator === 1 || showCreator === true : false;

    await prisma.template.create({
        data: {
            userId: user!.id,
            name,
            description,
            isPublic: isPublicBool,
            showCreator: showCreatorBool,
            cover: coverUrl,
            items: filesUrls,
            ...(itemMetadata && typeof itemMetadata === "object" ? { itemMetadata } : {})
        }
    });
});
