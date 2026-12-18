import forecastPractice from "./forecast-practice.go?raw";

// Keep both import blocks above all declarations. Only the learner's own
// implementation and the local practice server go in the download.
export function localForecastProject(code: string): string {
  const main = forecastPractice.indexOf("func main()");
  const implementation = code.replace(/^[ \t]*package[ \t]+main\b/m, "");
  return forecastPractice.slice(0, main) + implementation.trim() + "\n\n" + forecastPractice.slice(main);
}
