// `npm run build:content` writes this file; typecheck must pass in a worktree that has not built it.
// The bundle is checked at run time by parseBundle, so its static type stays unknown.
declare module '@clg/content/bundle.json' {
  const value: unknown;
  export default value;
}
