import type { Plan } from "./planner.ts";

type SchemaNode = {
  type?: string | string[];
  properties?: Record<string, SchemaNode>;
  items?: SchemaNode;
  anyOf?: SchemaNode[];
  oneOf?: SchemaNode[];
  required?: string[];
};

export type ToolDefinition = {
  name: string;
  description?: string;
  inputSchema?: SchemaNode & { required?: string[] };
};

export type ToolsFile = {
  source: string;
  result: { tools: ToolDefinition[] };
};

function objectSchema(schema: SchemaNode | undefined): SchemaNode | null {
  if (!schema) return null;
  if (schema.properties) return schema;
  const options = [...(schema.anyOf ?? []), ...(schema.oneOf ?? [])];
  return options.find((option) => option.properties) ?? null;
}

function checkValue(value: unknown, schema: SchemaNode | undefined, path: string, errors: string[]): void {
  if (!schema || value === null || value === undefined) return;
  if (Array.isArray(value)) {
    const itemSchema = schema.items ?? objectSchema(schema)?.items;
    if (!itemSchema) return;
    for (let index = 0; index < value.length; index += 1) {
      checkValue(value[index], itemSchema, `${path}[${index}]`, errors);
    }
    return;
  }
  if (typeof value !== "object") return;
  const node = objectSchema(schema);
  if (!node?.properties) return;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!node.properties[key]) errors.push(`${path}.${key} is not in the schema`);
    else checkValue(record[key], node.properties[key], `${path}.${key}`, errors);
  }
  for (const key of node.required ?? []) {
    if (!(key in record)) errors.push(`${path}.${key} is required`);
  }
}

export function validatePlan(plan: Plan, tools: ToolDefinition[]): string[] {
  const errors: string[] = [];
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  for (const step of plan.steps) {
    const tool = byName.get(step.tool);
    if (!tool) {
      errors.push(`unknown tool ${step.tool}`);
      continue;
    }
    const schema = tool.inputSchema ?? {};
    const properties = schema.properties ?? {};
    for (const key of Object.keys(step.args)) {
      if (!properties[key]) errors.push(`${step.tool}.${key} is not in the schema`);
      else checkValue(step.args[key], properties[key], `${step.tool}.${key}`, errors);
    }
    for (const key of schema.required ?? []) {
      if (!(key in step.args)) errors.push(`${step.tool}.${key} is required`);
    }
  }
  return errors;
}
