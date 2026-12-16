import { z } from 'zod'

const name = z
  .string()
  .min(1)
  .refine((value) => value.trim() === value)
const rules = z.record(name, z.record(name, z.number().finite().nonnegative()))

export function validGroupModelRatios(value: unknown, user: boolean): boolean {
  const result = rules.safeParse(value)
  return result.success && (user || !Object.hasOwn(result.data, '*'))
}
