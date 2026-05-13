import type { Provider } from '@/lib/types'
import type { AIProvider } from './base'
import { AnthropicProvider } from './anthropic'
import { OpenAIProvider } from './openai'

export function getProvider(provider: Provider): AIProvider {
  switch (provider) {
    case 'anthropic':
      return new AnthropicProvider()
    case 'openai':
      return new OpenAIProvider()
    default:
      throw new Error(`Unknown provider: ${provider}`)
  }
}

export { AnthropicProvider, OpenAIProvider }
export type { AIProvider }
