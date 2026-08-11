/** 生成唯一 ID（基于 crypto.randomUUID，nanoid 风格用途） */
export function generateId(): string {
  return crypto.randomUUID()
}
