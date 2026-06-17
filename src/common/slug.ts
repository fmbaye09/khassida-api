export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function uniqueSlug(
  prisma: { khassida: { findUnique: (args: { where: { slug: string } }) => Promise<{ id: string } | null> } },
  base: string,
  excludeId?: string,
): Promise<string> {
  let slug = slugify(base);
  if (!slug) slug = 'khassida';
  let candidate = slug;
  let n = 2;
  while (true) {
    const existing = await prisma.khassida.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${slug}-${n++}`;
  }
}
