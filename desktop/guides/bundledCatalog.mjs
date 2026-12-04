// These independently reviewed public tables ship with the application.
const bundledCatalogBuild = 102;

export function shouldUseInstalledCatalog(build) {
  return Number.isInteger(build) && build >= bundledCatalogBuild;
}
