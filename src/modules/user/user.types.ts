// ──────────────────────────────────────────────────
// User Types
// ──────────────────────────────────────────────────

export interface UserListItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  roles: string[];
  createdAt: Date;
}

export interface UserDetail extends UserListItem {
  updatedAt: Date;
  _count: {
    financialRecords: number;
  };
}
