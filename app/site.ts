export const site = (path: string) =>
  (process.env.NEXT_PUBLIC_BASE_PATH || "") + path;
