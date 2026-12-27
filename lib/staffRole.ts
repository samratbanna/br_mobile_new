/** "TEAM_LEADER" → "Team Leader" */
const titleCase = (text?: string | null) =>
  String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());

/** Callers and trainers keep their own follow-ups (same rule as the admin panel) */
export const canAssignFollowUp = (user: any): boolean => {
  if (user?.isOrgAdmin) return true;
  const role = String(user?.role?.name || '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  return !['CALLER', 'TELECALLER', 'TRAINER'].includes(role);
};

/**
 * Role name to show for the signed-in staff. Org admins, school / trainer
 * logins and referral users usually have no `role` record, so their label comes
 * from the account itself (same order as the admin panel header).
 * For display only: send `user.role.name` to the API, not this.
 */
export const staffRoleLabel = (user: any): string => {
  if (!user) return '';
  if (user.isOrgAdmin) return 'Admin';
  if (user.accountType === 'SCHOOL') return 'School';
  if (user.accountType === 'TRAINER') return 'Trainer';
  if (user.type === 'REFER') return 'Referral';
  return titleCase(user.role?.name) || (user.isReferralPartner ? 'Referral' : 'Staff');
};
