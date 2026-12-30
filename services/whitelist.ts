const INITIAL_WHITELIST = [
  'local@leading1.app'
];

export const getWhitelistedEmails = (): string[] => {
  const stored = localStorage.getItem('leading1_dynamic_whitelist');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error("Failed to parse dynamic whitelist", e);
    }
  }
  // Initialize whitelist
  localStorage.setItem('leading1_dynamic_whitelist', JSON.stringify(INITIAL_WHITELIST));
  return INITIAL_WHITELIST;
};

export const isWhitelisted = (email: string): boolean => {
  if (!email) return false;
  const list = getWhitelistedEmails();
  return list.map(e => e.toLowerCase()).includes(email.toLowerCase());
};

export const addWhitelistedEmail = (email: string): boolean => {
  const list = getWhitelistedEmails();
  const lowerEmail = email.toLowerCase().trim();
  if (list.map(e => e.toLowerCase()).includes(lowerEmail)) {
    return false;
  }
  list.push(lowerEmail);
  localStorage.setItem('leading1_dynamic_whitelist', JSON.stringify(list));
  return true;
};

export const removeWhitelistedEmail = (email: string): boolean => {
  const list = getWhitelistedEmails();
  const lowerEmail = email.toLowerCase().trim();
  const filtered = list.filter(e => e.toLowerCase() !== lowerEmail);
  if (filtered.length === list.length) {
    return false;
  }
  localStorage.setItem('leading1_dynamic_whitelist', JSON.stringify(filtered));
  return true;
};
