/** The outcomes a single requested service can be given during follow-up. */
export const SERVICE_OUTCOMES = ["Completed", "Pending", "Not needed", "Refused"] as const;
export type ServiceOutcome = (typeof SERVICE_OUTCOMES)[number];
