// ──────────────────────────────────────────────────
// Financial Record Types
// ──────────────────────────────────────────────────

export interface RecordListItem {
  id: string;
  amount: number;
  type: string;
  category: {
    id: string;
    name: string;
  };
  date: string;
  notes: string | null;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
}

export interface RecordDetail extends RecordListItem {
  updatedAt: Date;
}

export interface CategoryItem {
  id: string;
  name: string;
  type: string;
  description: string | null;
  _count: {
    records: number;
  };
}
