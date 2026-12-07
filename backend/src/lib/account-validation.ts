import { z } from "zod";

export const emailField = z.string().trim().email("Enter a valid email address.").max(254).toLowerCase();
export const nameField = z.string().trim().min(1, "Enter a name.").max(100);
export const passwordField = z.string().min(10, "Use at least 10 characters for your password.").max(128);
const requiredText = z.string().trim().min(1).max(180);

export const addressSchema = z.object({
  name: nameField,
  phone: z.string().trim().regex(/^\+?[\d ()-]{7,20}$/, "Enter a valid phone number."),
  line1: requiredText,
  line2: z.string().trim().max(180).default(""),
  city: requiredText,
  state: requiredText,
  postalCode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a six-digit Indian PIN code."),
  country: z.enum(["India", "IN"]).default("IN").transform(() => "IN"),
});
