export function getPublicSectionHref(pathname: string, sectionId: string) {
  return pathname === '/' ? `#${sectionId}` : `/#${sectionId}`
}
