import { z } from "zod";

export const updateAdminUserRoleSchema = z
  .object({
    role: z.enum(["USER", "ADMIN"], {
      required_error: "Rol zorunludur.",
      invalid_type_error: "Rol USER veya ADMIN olmalıdır.",
    }),
  })
  .strict();

export type UpdateAdminUserRoleInput = z.infer<typeof updateAdminUserRoleSchema>;
