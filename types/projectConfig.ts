export interface ProjectConfig {
  packageManager: "npm" | "yarn" | "pnpm"
  framework: "nextjs" | "react" | "vue" | "svelte"
  typescript: boolean
}
