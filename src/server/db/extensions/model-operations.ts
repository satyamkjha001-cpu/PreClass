import "server-only";

import { Prisma } from "@/generated/prisma/client";

// $allModels cannot know the concrete model, so describe the two methods used.
type QueryDelegate = {
  findUnique(args: object): Promise<never>;
  findFirst(args: object): Promise<unknown>;
};

export const modelOperations = Prisma.defineExtension({
  name: "model-operations",
  model: {
    $allModels: {
      async findById<T>(
        this: T,
        id: string,
      ): Promise<Prisma.Result<T, { where: { id: string } }, "findUnique">> {
        const context = Prisma.getExtensionContext(this);
        return (context as unknown as QueryDelegate).findUnique({ where: { id } });
      },

      async exists<T>(
        this: T,
        where: NonNullable<Prisma.Args<T, "findFirst">["where"]>,
      ): Promise<boolean> {
        const context = Prisma.getExtensionContext(this);
        const result = await (context as unknown as QueryDelegate).findFirst({
          where,
          select: { id: true },
        });
        return result !== null;
      },
    },
  },
});