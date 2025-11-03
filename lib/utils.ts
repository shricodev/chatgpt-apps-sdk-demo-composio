import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { z } from "zod";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function jsonSchemaPropertyToZod(
  property: any,
  description?: string,
): z.ZodTypeAny {
  const { type, nullable, default: defaultValue, enum: enumValues } = property;

  let schema: z.ZodTypeAny;

  // Handle enum types first
  if (enumValues && Array.isArray(enumValues)) {
    schema = z.enum(enumValues as [string, ...string[]]);
  }
  // Handle primitive types
  else if (type === "string") {
    schema = z.string();
  } else if (type === "integer" || type === "number") {
    schema = z.number();
  } else if (type === "boolean") {
    schema = z.boolean();
  } else if (type === "array") {
    schema = z.array(z.any());
  } else if (type === "object") {
    // Handle nested objects
    schema = z.record(z.any(), z.any());
  } else {
    // Fallback for unknown types
    schema = z.any();
  }

  if (description || property.description) {
    schema = schema.describe(description || property.description);
  }

  if (nullable === true) {
    schema = schema.nullable();
  }

  if (defaultValue !== undefined) {
    schema = schema.default(defaultValue);
  }

  return schema;
}

export function composioParametersToZod(parameters: any): z.ZodObject<any> {
  if (!parameters || !parameters.properties) {
    return z.object({});
  }

  const { properties, required = [] } = parameters;
  const shape: Record<string, z.ZodTypeAny> = {};

  // Convert each property
  for (const [key, prop] of Object.entries(properties)) {
    const isRequired = required.includes(key);
    let zodSchema = jsonSchemaPropertyToZod(prop as any);

    // Make optional if not in required array
    if (!isRequired) {
      zodSchema = zodSchema.optional();
    }

    shape[key] = zodSchema;
  }

  return z.object(shape);
}
