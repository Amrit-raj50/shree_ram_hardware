import { z } from "zod";
import { cleanText } from "@/lib/sanitize";

export const loginSchema = z.object({
  email: z.email({ error: "Please enter a valid email address." }).transform((v) =>
    cleanText(v).toLowerCase()
  ),
  password: z
    .string({ error: "Password is required." })
    .min(1, { error: "Password is required." })
    .max(200, { error: "Password is too long." }),
});

export type LoginInput = z.infer<typeof loginSchema>;
