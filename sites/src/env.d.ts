// Starlight ships no types for its overridable components.
declare module 'virtual:starlight/components/*' {
  const component: (props: Record<string, unknown>) => unknown
  export default component
}
