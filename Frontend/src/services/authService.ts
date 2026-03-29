import api from "./api";

/* ================= TYPES ================= */

export interface RegisterPayload {
  username: string;
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface ResetEmailPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  new_password: string;
}

export interface AuthResponse {
  message?: string;
  token?: string;
  user?: {
    id: number;
    username: string;
    email: string;
    role?: "admin" | "user";
  };
}

export type AdminUser = {
  id: number;
  username: string;
  full_name: string | null;
  email: string;
  role: "admin" | "user";
  created_at?: string | null;
  create_at?: string | null;
};

export type AdminCategory = {
  id: number;
  name: string;
  created_at?: string | null;
  create_at?: string | null;
};

export type SaveUserChangesPayload = {
  updates: Array<{ id: number; role: "admin" | "user" }>;
  deleteIds: number[];
};

/* ================= API CALLS ================= */

// Register
export const registerUser = async (
  data: RegisterPayload
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/register", {
    ...data,
    user_name: data.username,
  });
  return response.data;
};

// Login
export const loginUser = async (
  data: LoginPayload
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/login", {
    ...data,
    user_name: data.username,
  });
  return response.data;
};

// Get Users
export const getUsers = async () => {
  const response = await api.get<unknown>("/admin/getusers");
  const payload = response.data as
    | AdminUser[]
    | { success?: boolean; data?: AdminUser[]; users?: AdminUser[] };

  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }

  if (payload && Array.isArray(payload.users)) {
    return payload.users;
  }

  return [];
};

export const saveUserChanges = async (payload: SaveUserChangesPayload) => {
  const response = await api.post("/admin/savechanges", payload);
  return response.data;
};

export const getUserCategories = async () => {
  const response = await api.get<unknown>("/admin/getcategories");
  const payload = response.data as
    | AdminCategory[]
    | {
        success?: boolean;
        data?: AdminCategory[];
        categories?: AdminCategory[];
      };

  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }

  if (payload && Array.isArray(payload.categories)) {
    return payload.categories;
  }

  return [];
};

export const addUserCategory = async (name: string) => {
  const response = await api.post<{
    message?: string;
    data?: AdminCategory;
    category?: AdminCategory;
  }>("/admin/insertcategory", { name });

  const payload = response.data;
  return {
    message: payload.message ?? "Category added",
    data: payload.data ?? payload.category,
  };
};

export const deleteUserCategory = async (id: number) => {
  const response = await api.post<{
    message?: string;
    data?: AdminCategory;
    category?: AdminCategory;
  }>("/admin/deletecategory", { category_id: id });

  const payload = response.data;
  return {
    message: payload.message ?? "Category deleted",
    data: payload.data ?? payload.category,
  };
};

export const checkResetEmail = async (
  data: ResetEmailPayload
): Promise<{ message: string }> => {
  const response = await api.post<{ message: string }>(
    "/sendemail",
    data
  );
  return response.data;
};

export const resetPassword = async (
  data: ResetPasswordPayload
): Promise<{ message: string }> => {
  const response = await api.post<{ message: string }>("/resetpassword", data);
  return response.data;
};
