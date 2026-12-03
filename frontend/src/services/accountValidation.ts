import { z } from "zod";

const email = z.string().trim().max(254, "Email must be at most 254 characters.")
  .pipe(z.email("Enter a valid email address."));
const name = z.string().trim().min(1, "Enter your name.")
  .max(160, "Name must be at most 160 characters.");
const password = z.string().min(1, "Enter your password.");
const newPassword = z.string().min(8, "Use at least 8 characters for your new password.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a password of at most 72 UTF-8 bytes.");

export const loginSchema = z.object({
  email,
  password: password.max(256, "Password must be at most 256 characters."),
});
export const profileSchema = z.object({ name, email });
export const registrationSchema = profileSchema.extend({ password: newPassword });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  newPassword,
  confirmPassword: z.string().min(1, "Confirm your new password."),
}).refine((fields) => fields.newPassword === fields.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword,
});
