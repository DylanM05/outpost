declare module "@live-codes/clang-wasm" {
  export interface Compiler {
    run(code: string): Promise<{
      stdout: string;
      stderr: string;
      errors: string[];
      exitCode: number | null;
    }>;
    dispose(): void;
  }

  export function createCompiler(language: "c", options: {
    baseUrl?: string;
    std: "gnu17";
    compileArgs: string[];
  }): Promise<Compiler>;
}
