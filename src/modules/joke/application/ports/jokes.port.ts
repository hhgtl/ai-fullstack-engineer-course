export type Joke =
  | { kind: 'one-liner'; text: string }
  | { kind: 'setup-punchline'; setup: string; punchline: string }

// Outbound port for jokes.
// Throws JokesUnavailableError when a joke cannot be fetched.
export interface Jokes {
  getRandomJoke(): Promise<Joke>
}
