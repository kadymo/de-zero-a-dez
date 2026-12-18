import { prisma } from "@/server/lib/prisma";

export default defineEventHandler(async (event) => {
    const { id } = getRouterParams(event);
    if (!id) {
        return { ok: false };
    }

    await prisma.template.updateMany({
        where: { id },
        data: {
            views: { increment: 1 }
        }
    });

    return { ok: true };
});
