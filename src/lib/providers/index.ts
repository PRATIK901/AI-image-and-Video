import "server-only";

import { falProvider } from "./fal.ts";
import { prodiaProvider } from "./prodia.ts";
import type { AIProvider, JobProviderName } from "./types.ts";

// One place to get a provider by the name stored in models.provider / jobs.provider.
// OpenRouter is not here: text is a direct call (generateJson in ./openrouter.ts), not a job.

const providers: Record<JobProviderName, AIProvider> = {
  fal: falProvider,
  prodia: prodiaProvider,
};

export function getProvider(name: JobProviderName): AIProvider {
  return providers[name];
}

export { ProviderError } from "./types.ts";
export type {
  AIProvider,
  JobProviderName,
  JobResult,
  JobState,
  JobStatus,
  ResultFile,
} from "./types.ts";
