import type { Mission } from "../content/parse";
import audit from "./audit.c?raw";

// Export only the player's source and public practice cases. Building the
// driver locally requires no browser runtime, package manager or network.
export function localCProject(mission: Pick<Mission, "checks" | "setup">, code: string): string {
  const prelude = mission.setup.trim() === "allocation-audit" ? audit : "";
  return [
    "// Outpost practice build. Edit your implementation below and recompile.",
    prelude,
    "// Your implementation",
    code,
    "",
    "// Practice checks",
    "#include <stdio.h>",
    "#include <string.h>",
    "",
    "static int op_failures;",
    "static void check(const char *name, int ok, const char *hint) {",
    '    printf("%s  %s\\n", ok ? "PASS" : "FAIL", name);',
    '    if (!ok) { printf("      %s\\n", hint); op_failures++; }',
    "}",
    ...(mission.checks.includes("expect_int(") ? [
      "static void expect_int(const char *name, long long got, long long want) {",
      "    char message[96];",
      '    snprintf(message, sizeof message, "Expected %lld, got %lld.", want, got);',
      "    check(name, got == want, message);",
      "}",
    ] : []),
    "",
    "int main(void) {",
    ...mission.checks.split("\n").map(line => "    " + line),
    "    return op_failures != 0;",
    "}",
    "",
  ].join("\n");
}
