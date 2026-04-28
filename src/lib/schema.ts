import { z } from "zod";

// The contract between the scraper's xlsx output and the dashboard.
// If the scraper drifts, the parser fails with a precise message
// instead of silently writing garbage to the DB.

export const PricePointSchema = z.object({
  carrier: z.string(),
  service: z.string().nullable(),
  origin: z.string().nullable(),
  destination: z.string().nullable(),
  zone: z.string().nullable(),
  weight_kg: z.number().nullable(),
  weight_label: z.string().nullable(),
  price_usd: z.number().nullable(),
  price_bs: z.number().nullable(),
  payment: z.string().nullable(),
  delivery: z.string().nullable(),
  usd_per_kg: z.number().nullable(),
  pricing_model: z.string().nullable(),
  notes: z.string().nullable(),
  source_url: z.string().nullable(),
});

export const CarrierSchema = z.object({
  name: z.string(),
  site: z.string().nullable(),
  tier: z.string().nullable(),
  pricing_model: z.string().nullable(),
  strength: z.string().nullable(),
  weak_spot: z.string().nullable(),
  status: z.string().nullable(),
});

export const SurchargeSchema = z.object({
  carrier: z.string(),
  iva: z.string().nullable(),
  fpo: z.string().nullable(),
  insurance: z.string().nullable(),
  fuel_surcharge: z.string().nullable(),
  cod_premium: z.string().nullable(),
  domicilio_premium: z.string().nullable(),
  other: z.string().nullable(),
});

export const OpportunitySchema = z.object({
  opportunity: z.string(),
  market_problem: z.string().nullable(),
  aerocav_play: z.string().nullable(),
  priority: z.string().nullable(),
});

export const SnapshotPayloadSchema = z.object({
  scraped_at: z.string().datetime(),
  bcv_rate_bs_per_usd: z.number().positive(),
  notes: z.string().optional(),
  price_points: z.array(PricePointSchema),
  carriers: z.array(CarrierSchema),
  surcharges: z.array(SurchargeSchema),
  opportunities: z.array(OpportunitySchema),
});

export type PricePoint = z.infer<typeof PricePointSchema>;
export type Carrier = z.infer<typeof CarrierSchema>;
export type Surcharge = z.infer<typeof SurchargeSchema>;
export type Opportunity = z.infer<typeof OpportunitySchema>;
export type SnapshotPayload = z.infer<typeof SnapshotPayloadSchema>;
