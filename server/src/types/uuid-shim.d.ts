declare module "uuid" {
  export function v4(
    options?: any,
    buffer?: Uint8Array,
    offset?: number
  ): string;
}

declare module "uuid/dist/esm-browser/index.js" {
  export * from "uuid";
}
