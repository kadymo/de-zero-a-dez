import { getServerSession } from "#auth";
import { prisma } from "@/server/lib/prisma";

export default defineEventHandler(async (event) => {
    const { templateId, columns, tierRows } = await readBody(event);

    const session = await getServerSession(event);

    if (!session) {
        throw createError({
            status: 400
        });
    }

    const user = await prisma.user.findFirst({
        where: {
            email: session.user?.email
        },
        include: { rankings: true }
    });

    const rankingIsAlreadySaved = user?.rankings.find((r) => r.templateId === templateId);

    if (rankingIsAlreadySaved) {
        const updateData: Record<string, any> = {};
        if (columns !== undefined) updateData.columns = columns;
        if (tierRows !== undefined) updateData.tierRows = tierRows;

        await prisma.ranking.update({
            where: { id: rankingIsAlreadySaved.id },
            data: updateData
        });

        return;
    }

    await prisma.ranking.create({
        data: {
            userId: user!.id,
            templateId,
            columns: columns ?? [],
            ...(tierRows !== undefined ? { tierRows } : {})
        }
    });
});
