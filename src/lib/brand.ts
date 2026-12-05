// Single source for the product name: metadata, headers and dynamic tab titles all read from here.
export const APP_NAME = "Digvijay Docs";

/** Browser-tab title for client-side pages (static pages use the metadata title template). */
export const tabTitle = (page: string) => `${page} · ${APP_NAME}`;
