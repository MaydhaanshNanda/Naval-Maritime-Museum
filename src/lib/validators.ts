import { z } from "zod";
import { ArtifactCategory, EventType, InquiryType, PaymentMethod, PublishStatus, StaffRole, TierCode } from "@prisma/client";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const bookingRequestSchema = z.object({
  visitorName: z.string().trim().min(2).max(120),
  visitorEmail: z.string().trim().email().max(255),
  visitorPhone: z.string().trim().regex(/^[+\d\s-]{8,20}$/, "Enter a valid phone number"),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(3).max(32),
  expectedTotalInr: z.number().int().nonnegative().optional(),
  turnstileToken: z.string().optional(),
  items: z
    .array(
      z.object({
        tierId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export const recoverBookingSchema = z.object({
  bookingCode: z.string().trim().min(6).max(32),
  contact: z.string().trim().min(5).max(255),
  turnstileToken: z.string().optional(),
});

export const walkInSchema = z.object({
  paymentMethod: z.enum([PaymentMethod.CASH, PaymentMethod.GATE_UPI]),
  visitorName: z.string().trim().max(120).optional(),
  items: z
    .array(
      z.object({
        tierId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export const checkinSchema = z
  .object({
    qr_token: z.string().trim().min(10).optional(),
    booking_code: z.string().trim().min(4).optional(),
  })
  .refine((v) => Boolean(v.qr_token || v.booking_code), {
    message: "Either qr_token or booking_code is required.",
  });

export const inquirySchema = z.object({
  inquiryType: z.nativeEnum(InquiryType),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().regex(/^[+\d\s-]{8,20}$/),
  institutionName: z.string().trim().max(200).optional(),
  groupSize: z.number().int().min(1).max(500).optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  message: z.string().trim().min(5).max(2000),
  turnstileToken: z.string().optional(),
});

export const pricingUpdateSchema = z.object({
  tiers: z.array(
    z.object({
      id: z.string().uuid(),
      code: z.nativeEnum(TierCode),
      label: z.string().trim().min(2).max(100),
      priceInr: z.number().int().min(0).max(50000),
      description: z.string().max(300).nullable().optional(),
      isActive: z.boolean(),
    })
  ),
});

export const artifactUpsertSchema = z.object({
  legacyId: z.number().int().positive().nullable().optional(),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(200),
  category: z.nativeEnum(ArtifactCategory),
  summary: z.string().trim().min(5).max(500),
  historyMarkdown: z.string().trim().min(10),
  imageUrl: z.string().url(),
  audioUrl: z.string().url().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

export const videoUpsertSchema = z.object({
  title: z.string().trim().min(2).max(200),
  youtubeVideoId: z.string().trim().regex(/^[A-Za-z0-9_-]{11}$/, "Must be an 11-character YouTube video ID"),
  caption: z.string().max(300).nullable().optional(),
  isFeaturedHome: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

export const eventUpsertSchema = z.object({
  title: z.string().trim().min(2).max(200),
  type: z.nativeEnum(EventType),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
  expiresAt: z.string().datetime().nullable().optional(),
  description: z.string().trim().min(5).max(3000),
  posterUrl: z.string().url().nullable().optional(),
});

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(10).max(128),
  role: z.nativeEnum(StaffRole),
});
