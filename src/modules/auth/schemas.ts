import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address"));

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name must be at most 80 characters"),
  email,
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password is too long"),
});

// Login deliberately skips length rules: any mismatch is the same generic 401.
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PublicUser = { id: string; name: string; email: string };
