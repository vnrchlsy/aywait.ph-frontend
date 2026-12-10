import type { Database } from './database.types'

export type Platform = Database['public']['Enums']['platform']
export type ReportCategory = Database['public']['Enums']['report_category']
export type SourceType = Database['public']['Enums']['source_type']

export const PLATFORM_LABELS: Record<Platform, string> = {
  move_it: 'Move It',
  angkas: 'Angkas',
  joyride: 'JoyRide',
  grab: 'Grab',
  other: 'Other',
}

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  harassment: 'Harassment',
  reckless_driving: 'Reckless driving',
  route_deviation: 'Route deviation',
  unsafe_gear: 'Unsafe gear',
  overcharging: 'Overcharging',
  other: 'Other',
}

export const SOURCE_LABELS: Record<SourceType, string> = {
  verified_booking: 'Verified booking',
  public_post: 'From a public post',
}

export type DisputeReason = Extract<
  Database['public']['Enums']['review_reason'],
  'new_owner' | 'borrowed_vehicle' | 'cleared_by_platform' | 'wrong_plate' | 'unredacted_pii'
>

/** The only reasons the dispute form offers (older review_reason values stay in the enum for old rows). */
export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  new_owner: 'New vehicle owner / recently bought or transferred',
  borrowed_vehicle: 'Different rider was borrowing or renting the vehicle',
  cleared_by_platform: 'Cleared or dismissed by Grab / Angkas / Move It / JoyRide',
  wrong_plate: 'Incorrect plate number / mistaken identity',
  unredacted_pii: 'Contains unredacted personal info (face, name, phone number)',
}
