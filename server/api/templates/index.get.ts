import { Prisma } from "@prisma/client";
import { prisma } from "@/server/lib/prisma";

type SortMode = "popular" | "views" | "rankings" | "recent";

const VALID_SORTS = new Set<SortMode>(["popular", "views", "rankings", "recent"]);

export default defineEventHandler(async (event) => {
    const query = getQuery(event);
    const search = ((query.search as string) || "").trim();
    const page = Math.max(1, parseInt((query.page as string) || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt((query.limit as string) || "15", 10)));
    const skip = (page - 1) * limit;

    const rawSort = (query.sort as string) || "popular";
    const sort: SortMode = VALID_SORTS.has(rawSort as SortMode) ? (rawSort as SortMode) : "popular";

    const where = {
        ...(search
            ? {
                  name: {
                      contains: search,
                      mode: "insensitive" as const
                  }
              }
            : {}),
        isPublic: true
    };

    const include = {
        user: {
            select: {
                name: true,
                image: true
            }
        },
        _count: {
            select: {
                rankings: true
            }
        }
    };

    let templates;
    let total: number;

    if (sort === "popular") {
        // Composite engagement + gentle time-decay score:
        // (views * 1 + shares * 3 + rankings * 5 + 1) / (ageDays + 7)^0.35
        const searchPattern = `%${search}%`;
        const searchClause = search
            ? Prisma.sql`AND t."name" ILIKE ${searchPattern}`
            : Prisma.empty;

        const [rankedRows, countTotal] = await Promise.all([
            prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
                SELECT t."id"
                FROM "templates" t
                LEFT JOIN "rankings" r ON r."templateId" = t."id"
                WHERE t."isPublic" = true
                ${searchClause}
                GROUP BY t."id"
                ORDER BY
                    (
                        (t."views" * 1.0 + t."shares" * 3.0 + COUNT(r."id") * 5.0 + 1.0)
                        / POWER(GREATEST(EXTRACT(EPOCH FROM (NOW() - t."createdAt")) / 86400.0, 0) + 7.0, 0.35)
                    ) DESC,
                    t."createdAt" DESC
                LIMIT ${limit}
                OFFSET ${skip}
            `),
            prisma.template.count({ where })
        ]);

        total = countTotal;

        if (rankedRows.length === 0) {
            templates = [];
        } else {
            const orderedIds = rankedRows.map((row) => row.id);
            const fetched = await prisma.template.findMany({
                where: { id: { in: orderedIds } },
                include
            });
            const byId = new Map(fetched.map((t) => [t.id, t]));
            templates = orderedIds
                .map((id) => byId.get(id))
                .filter((t): t is NonNullable<typeof t> => Boolean(t));
        }
    } else {
        const orderBy =
            sort === "views"
                ? [{ views: "desc" as const }, { rankings: { _count: "desc" as const } }, { createdAt: "desc" as const }]
                : sort === "rankings"
                  ? [{ rankings: { _count: "desc" as const } }, { views: "desc" as const }, { createdAt: "desc" as const }]
                  : [{ createdAt: "desc" as const }];

        const [fetched, countTotal] = await Promise.all([
            prisma.template.findMany({
                where,
                include,
                skip,
                take: limit,
                orderBy
            }),
            prisma.template.count({ where })
        ]);

        templates = fetched;
        total = countTotal;
    }

    const sanitizedTemplates = templates.map((template) => ({
        ...template,
        user: template.showCreator ? template.user : null
    }));

    return {
        templates: sanitizedTemplates,
        total,
        page,
        limit,
        sort,
        totalPages: Math.ceil(total / limit)
    };
});
