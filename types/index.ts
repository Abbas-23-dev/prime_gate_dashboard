/** Line item on a material issue form (S/N column). */
export interface FormItem {
  sn: number;
  itemCode: string;
  itemDescription: string;
  qty: number;
  unit: string;
  remarks: string;
}

export interface MaterialIssueForm {
  id: string;
  date: string;
  /** MI FROM / issuing location (header right column). */
  miFrom?: string;
  project: string;
  siteId: string;
  receiverCompany: string;
  receiverName: string;
  requestedBy: string;
  sentThrough: string;
  contactNumber: string;
  vehicleNumber: string;
  items: FormItem[];
  /** Issued by — signatory name. */
  issuedBy: string;
  issuedBySignature?: string;
  issuedByDate?: string;
  /** Received by — signatory name. */
  receivedBy: string;
  receivedById?: string;
  receivedByMobile?: string;
  receivedByDate?: string;
  receivedBySignature?: string;
  createdAt: string;
  /** Set on updates (e.g. after edit save). */
  updatedAt?: string;
  /** Display name of the user who last saved an edit (dashboard). */
  updatedBy?: string;
  /** Email of the user who last saved an edit (optional audit). */
  updatedByEmail?: string;
  /** When set, used for dashboard pending counts (e.g. pending, draft, completed). */
  status?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  signature: string;
}

/** Firestore `users/{uid}` profile fields (id comes from Auth / doc id). */
export type UserProfileRecord = Omit<User, "id">;

/** Auth context value (Firebase session + app user profile). */
export type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export type Theme = "light" | "dark";

/** Value provided by a React theme context (light/dark + setters). */
export type ThemeContext = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};
