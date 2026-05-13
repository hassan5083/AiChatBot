// Tool definitions in a provider-agnostic shape.
// Converted to Anthropic/OpenAI format in each provider module.

export interface ToolParam {
  type: string
  description: string
  enum?: string[]
  items?: { type: string }
}

export interface ToolDefinition {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, ToolParam>
    required: string[]
  }
}

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'render_kpi_card',
    description: 'Render a KPI metric card showing a single key number. Use for totals, averages, counts, or any single-value metric. Optionally include a comparison value for period-over-period context.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Metric name, e.g. "Total Revenue" or "Average Order Value"' },
        sql: { type: 'string', description: 'SQL query that returns exactly one row with one numeric column' },
        comparison_sql: { type: 'string', description: 'Optional SQL returning one numeric value for comparison (e.g. prior period)' },
        prefix: { type: 'string', description: 'Value prefix, e.g. "$"' },
        suffix: { type: 'string', description: 'Value suffix, e.g. "%" or " orders"' },
        description: { type: 'string', description: 'Brief label for context, e.g. "Jan–Dec 2024"' },
      },
      required: ['title', 'sql'],
    },
  },
  {
    name: 'render_chart',
    description: 'Render an interactive chart (line, bar, pie) or data table. Use for trends, comparisons, rankings, and distributions.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Chart title' },
        chart_type: {
          type: 'string',
          description: 'Chart type: line for trends, bar for comparisons, pie for shares, table for detailed data',
          enum: ['line', 'bar', 'pie', 'table'],
        },
        sql: { type: 'string', description: 'SQL query returning tabular results. All columns become chart data.' },
        x_key: { type: 'string', description: 'Column name for X axis or row label' },
        y_keys: {
          type: 'array',
          description: 'One or more column names for Y axis values',
          items: { type: 'string' },
        },
        description: { type: 'string', description: 'Optional subtitle or context for the chart' },
      },
      required: ['title', 'chart_type', 'sql', 'x_key', 'y_keys'],
    },
  },
  {
    name: 'render_suggestions',
    description: 'Render 2–3 interactive follow-up suggestion chips the user can click to continue the conversation. Always call this as your last tool call.',
    parameters: {
      type: 'object',
      properties: {
        suggestions: {
          type: 'array',
          description: 'List of follow-up suggestions',
          items: { type: 'string' },
        },
      },
      required: ['suggestions'],
    },
  },
]

// Convert to Anthropic tool format
export function toAnthropicTools() {
  return TOOL_DEFINITIONS.map(t => ({
    name: t.name,
    description: t.description,
    input_schema: t.parameters,
  }))
}

// Convert to OpenAI tool format
export function toOpenAITools() {
  return TOOL_DEFINITIONS.map(t => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }))
}
