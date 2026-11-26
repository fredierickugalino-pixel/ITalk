export function isActiveAccountStatus(status: string | null | undefined): boolean {
  return status?.trim().toLowerCase() === 'active';
}
