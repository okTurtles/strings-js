// Lets tsc compile `index.ts`. It is not shipped: in an Astro project, Astro's tooling types `.astro` imports.
declare module '*.astro' {
  const Component: (props: Record<string, unknown>) => unknown
  export default Component
}
