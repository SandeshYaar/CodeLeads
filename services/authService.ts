export interface UserProfile {
  email: string;
  name: string;
  role: 'pro' | 'client' | 'admin';
  isUnlimited: boolean;
  passTier?: 'national' | 'international' | 'ultimate' | 'free';
  unlockedStates: string[];
  leadsUsed?: number;
  leadLimit?: number;
  createdAt?: number;
  token?: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  paymentId: string;
  userEmail: string;
  userName: string;
  stateName: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  timestamp: number;
}

const ALL_INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
  'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Chandigarh', 
  'Puducherry', 'All India', 'Global'
];

const DEFAULT_ACCOUNTS: Array<{
  email: string;
  name: string;
  role: 'admin' | 'client';
  isUnlimited: boolean;
  leadLimit: number;
  leadsUsed: number;
  createdAt: number;
  unlockedStates: string[];
}> = [];

export const authService = {
  getStoredUser(): UserProfile | null {
    const saved = localStorage.getItem('leading1_active_user');
    if (saved) {
      try {
        const user = JSON.parse(saved);
        return user;
      } catch {
        return null;
      }
    }
    return null;
  },

  saveUser(user: UserProfile) {
    localStorage.setItem('leading1_active_user', JSON.stringify(user));
    localStorage.setItem('leading1_user_email', user.email);
    if (user.unlockedStates) {
      localStorage.setItem('leading1_unlocked_states', JSON.stringify(user.unlockedStates));
    }
  },

  login(emailInput: string, passwordInput: string): { success: boolean; user?: UserProfile; error?: string } {
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();

    // Check Sandesh Master Admin
    const found = DEFAULT_ACCOUNTS.find(acc => acc.email.toLowerCase() === email && acc.password === password);
    if (found) {
      const profile: UserProfile = {
        email: found.email,
        name: found.name,
        role: found.role as any,
        isUnlimited: found.isUnlimited,
        leadLimit: found.leadLimit,
        leadsUsed: found.leadsUsed,
        createdAt: found.createdAt,
        unlockedStates: found.unlockedStates
      };
      this.saveUser(profile);
      return { success: true, user: profile };
    }

    // Check registered clients
    const customUsers = this.getRegisteredUsersRaw();
    const match = customUsers.find((u: any) => u.email.toLowerCase() === email && u.password === password);
    if (match) {
      const profile: UserProfile = {
        email: match.email,
        name: match.name || match.email.split('@')[0],
        role: match.role || 'client',
        isUnlimited: !!match.isUnlimited,
        leadLimit: match.leadLimit || 20,
        leadsUsed: match.leadsUsed || 0,
        createdAt: match.createdAt || Date.now(),
        unlockedStates: match.unlockedStates || []
      };
      this.saveUser(profile);
      return { success: true, user: profile };
    }

    return { success: false, error: 'Invalid email or password' };
  },

  register(emailInput: string, passwordInput: string, nameInput: string): { success: boolean; user?: UserProfile; error?: string } {
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();
    const name = nameInput.trim();

    if (!email || !password) {
      return { success: false, error: 'Email and password are required' };
    }

    const users = this.getRegisteredUsersRaw();

    if (users.some((u: any) => u.email.toLowerCase() === email) || DEFAULT_ACCOUNTS.some(a => a.email.toLowerCase() === email)) {
      return { success: false, error: 'Account with this email already exists' };
    }

    const newUser = {
      email,
      password,
      name: name || email.split('@')[0],
      role: 'client',
      isUnlimited: false,
      leadLimit: 20, // 20 free trial leads
      leadsUsed: 0,
      createdAt: Date.now(),
      unlockedStates: []
    };

    users.push(newUser);
    localStorage.setItem('leading1_registered_users', JSON.stringify(users));

    const profile: UserProfile = {
      email: newUser.email,
      name: newUser.name,
      role: 'client',
      isUnlimited: false,
      leadLimit: 20,
      leadsUsed: 0,
      createdAt: newUser.createdAt,
      unlockedStates: []
    };
    this.saveUser(profile);
    return { success: true, user: profile };
  },

  logout() {
    localStorage.removeItem('leading1_active_user');
  },

  // ----------------------------------------------------
  // ADMIN PORTAL USER & STATE MANAGEMENT METHODS
  // ----------------------------------------------------

  getRegisteredUsersRaw(): any[] {
    const customUsersRaw = localStorage.getItem('leading1_registered_users');
    if (customUsersRaw) {
      try {
        return JSON.parse(customUsersRaw);
      } catch {
        return [];
      }
    }
    return [];
  },

  getAllUsers(): UserProfile[] {
    const registered = this.getRegisteredUsersRaw().map(u => ({
      email: u.email,
      name: u.name,
      role: (u.role || 'client') as any,
      isUnlimited: !!u.isUnlimited,
      leadLimit: u.leadLimit || 20,
      leadsUsed: u.leadsUsed || 0,
      createdAt: u.createdAt || Date.now(),
      unlockedStates: u.unlockedStates || []
    }));

    const adminProfile: UserProfile = {
      email: DEFAULT_ACCOUNTS[0].email,
      name: DEFAULT_ACCOUNTS[0].name,
      role: 'admin',
      isUnlimited: true,
      leadLimit: 999999,
      leadsUsed: 0,
      createdAt: DEFAULT_ACCOUNTS[0].createdAt,
      unlockedStates: ALL_INDIAN_STATES
    };

    return [adminProfile, ...registered];
  },

  adminCreateUser(userData: {
    email: string;
    name: string;
    password: string;
    leadLimit?: number;
    isUnlimited?: boolean;
    unlockedStates?: string[];
  }): { success: boolean; error?: string } {
    const email = userData.email.trim().toLowerCase();
    const users = this.getRegisteredUsersRaw();

    if (users.some((u: any) => u.email.toLowerCase() === email) || DEFAULT_ACCOUNTS.some(a => a.email.toLowerCase() === email)) {
      return { success: false, error: 'User with this email already exists' };
    }

    const newUser = {
      email,
      password: userData.password.trim() || 'Leading1_123',
      name: userData.name.trim() || email.split('@')[0],
      role: 'client',
      isUnlimited: !!userData.isUnlimited,
      leadLimit: userData.leadLimit || 20,
      leadsUsed: 0,
      createdAt: Date.now(),
      unlockedStates: userData.unlockedStates || []
    };

    users.push(newUser);
    localStorage.setItem('leading1_registered_users', JSON.stringify(users));
    return { success: true };
  },

  adminUpdateUser(emailInput: string, updates: Partial<UserProfile> & { password?: string }): boolean {
    const email = emailInput.trim().toLowerCase();
    const users = this.getRegisteredUsersRaw();
    const idx = users.findIndex((u: any) => u.email.toLowerCase() === email);

    if (idx === -1) return false;

    users[idx] = {
      ...users[idx],
      ...updates
    };

    localStorage.setItem('leading1_registered_users', JSON.stringify(users));

    // If currently logged in user is being updated, refresh session
    const active = this.getStoredUser();
    if (active && active.email.toLowerCase() === email) {
      this.saveUser({
        ...active,
        ...updates
      });
    }

    return true;
  },

  adminDeleteUser(emailInput: string): boolean {
    const email = emailInput.trim().toLowerCase();
    if (email === 'local@leading1.app') return false;

    const users = this.getRegisteredUsersRaw();
    const filtered = users.filter((u: any) => u.email.toLowerCase() !== email);
    localStorage.setItem('leading1_registered_users', JSON.stringify(filtered));

    // Clear CRM data for deleted user
    const userKey = email.split('@')[0].toUpperCase();
    localStorage.removeItem(`leading1_crm_data_${userKey}`);
    localStorage.removeItem(`codehtml_crm_data_${userKey}`);

    return true;
  },

  adminUnlockStateForUser(emailInput: string, stateName: string): boolean {
    const email = emailInput.trim().toLowerCase();
    const users = this.getRegisteredUsersRaw();
    const user = users.find((u: any) => u.email.toLowerCase() === email);
    if (!user) return false;

    const currentStates: string[] = user.unlockedStates || [];
    if (!currentStates.includes(stateName)) {
      currentStates.push(stateName);
      user.unlockedStates = currentStates;
      localStorage.setItem('leading1_registered_users', JSON.stringify(users));

      // Also log payment record as Admin Comp
      this.recordPayment({
        id: crypto.randomUUID(),
        orderId: `admin_comp_${Date.now()}`,
        paymentId: `admin_granted_${Date.now()}`,
        userEmail: email,
        userName: user.name || email,
        stateName,
        amount: 1000,
        status: 'paid',
        timestamp: Date.now()
      });
    }
    return true;
  },

  // ----------------------------------------------------
  // PAYMENT & REVENUE TRACKING
  // ----------------------------------------------------

  getPaymentRecords(): PaymentRecord[] {
    const saved = localStorage.getItem('leading1_payment_records');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  },

  recordPayment(record: PaymentRecord) {
    const list = this.getPaymentRecords();
    list.unshift(record);
    localStorage.setItem('leading1_payment_records', JSON.stringify(list));
  },

  getTotalRevenue(): number {
    const payments = this.getPaymentRecords();
    return payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
  }
};
