// Categories the bot offers, in the order they are listed to the user.
export const JOKE_CATEGORIES = [
  { id: 'any', description: 'будь-яка' },
  { id: 'programming', description: 'про програмування' },
  { id: 'misc', description: 'різне' },
  { id: 'pun', description: 'каламбури' },
  { id: 'spooky', description: 'моторошні' },
  { id: 'christmas', description: 'різдвяні' },
] as const

export type JokeCategory = (typeof JOKE_CATEGORIES)[number]['id']

export type ParseJokeCategoryResult =
  | { ok: true; category: JokeCategory }
  | { ok: false; error: 'missing' }
  | { ok: false; error: 'unknown'; input: string }

// Parses the argument of "/joke <category>", case-insensitive.
export function parseJokeCategory(input: string): ParseJokeCategoryResult {
  const value = input.trim()
  if (!value) {
    return { ok: false, error: 'missing' }
  }

  const category = JOKE_CATEGORIES.find(({ id }) => id === value.toLowerCase())
  return category ? { ok: true, category: category.id } : { ok: false, error: 'unknown', input: value }
}
