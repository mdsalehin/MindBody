export const blocksConfig = {
    apiUrl: import.meta.env.VITE_BLOCKS_API_URL,
    appDomain: import.meta.env.VITE_BLOCKS_APP_DOMAIN,
    oidcUrl: import.meta.env.VITE_BLOCKS_OIDC_URL,
    oidcClientId: import.meta.env.VITE_BLOCKS_OIDC_CLIENT_ID || "",
    oidcScope: import.meta.env.VITE_BLOCKS_OIDC_SCOPE || "openid profile",
    // This project's tenant id -- sent as the x-blocks-key header on every
    // Blocks API call, and as tenant_id on the OIDC login request.
    xBlocksKey: import.meta.env.VITE_BLOCKS_X_BLOCKS_KEY
};
export function isBlocksConfigured() {
    return Boolean(blocksConfig.apiUrl && blocksConfig.xBlocksKey && blocksConfig.appDomain);
}
