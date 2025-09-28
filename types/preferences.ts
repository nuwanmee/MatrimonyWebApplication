import { z } from 'zod';

const weightSchema = z.object({
  weight: z.number().min(0).max(100),
  enabled: z.boolean()
});

const rangeSchema = z.object({
  min: z.number(),
  max: z.number(),
  weight: weightSchema
}).refine(data => data.min <= data.max, {
  message: "Min must be less than or equal to Max",
  path: ["min"]
});

const selectablePreferenceSchema = z.object({
  value: z.string().nullable(),
  weight: weightSchema
});

export const userPreferencesSchema = z.object({
  ageRange: rangeSchema.refine(data => data.min >= 18 && data.max <= 100, {
    message: "Age must be between 18 and 100"
  }),
  heightRange: rangeSchema.refine(data => data.min >= 140 && data.max <= 220, {
    message: "Height must be between 140cm and 220cm"
  }),
  locations: z.object({
    districts: z.array(z.string()),
    weight: weightSchema
  }),
  religion: selectablePreferenceSchema,
  caste: selectablePreferenceSchema,
  education: selectablePreferenceSchema
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

