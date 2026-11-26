import { getTableConfig, SQLiteTable } from "drizzle-orm/sqlite-core";

import * as schema from "@/shared/database/schema";

export const MAXIMUM_MESSAGE_LENGTH = 300;
export const MAXIMUM_STACK_LENGTH = 4000;

const REMOVED = "…";

const schemaIdentifiers = new Set(
  (Object.values(schema) as unknown[])
    .filter((value): value is SQLiteTable => value instanceof SQLiteTable)
    .flatMap((table) => {
      const { name, columns } = getTableConfig(table);
      return [name, ...columns.map((column) => column.name)];
    }),
);

function removeParams(text: string) {
  return text.replace(/params:[\s\S]*?(?=\n\s+at |$)/g, `params: ${REMOVED}`);
}

function removeQuotedStrings(text: string) {
  return text
    .replace(/'(?:[^'\\]|\\.)*'/g, `'${REMOVED}'`)
    .replace(/"((?:[^"\\]|\\.)*)"/g, (quoted, content: string) =>
      schemaIdentifiers.has(content) ? quoted : `"${REMOVED}"`,
    );
}

function removeSqlValues(text: string) {
  return text
    .replace(/\bvalues\s*((?:\([^)]*\)\s*,?\s*)+)/gi, (_match, rows: string) => {
      const sanitizedRows = rows.replace(/\(([^)]*)\)/g, (_row, items: string) => {
        const sanitizedItems = items
          .split(",")
          .map((item) => (item.trim() === "?" ? "?" : REMOVED))
          .join(", ");
        return `(${sanitizedItems})`;
      });
      return `values ${sanitizedRows}`;
    })
    .replace(
      /\bset\b([^\n]*?)(?=\bwhere\b|\breturning\b|\n|$)/gi,
      (_match, assignments: string) => {
        const sanitizedAssignments = assignments.replace(
          /=(?!\s*\?)\s*[^,]*?(?=\s*(?:,|$))/g,
          `= ${REMOVED}`,
        );
        return `set${sanitizedAssignments}`;
      },
    );
}

function sanitize(text: string) {
  return removeSqlValues(removeQuotedStrings(removeParams(text)));
}

function truncate(text: string, maximumLength: number) {
  return text.length > maximumLength ? `${text.slice(0, maximumLength - 1)}${REMOVED}` : text;
}

export function sanitizeErrorMessage(message: string) {
  return truncate(sanitize(message), MAXIMUM_MESSAGE_LENGTH);
}

export function sanitizeErrorStack(stack: string) {
  return truncate(sanitize(stack), MAXIMUM_STACK_LENGTH);
}
