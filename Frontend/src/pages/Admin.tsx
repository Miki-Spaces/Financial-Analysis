import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  addUserCategory,
  deleteUserCategory,
  getUserCategories,
  getUsers,
  saveUserChanges,
  type AdminCategory,
  type AdminUser,
} from "../services/authService";

type UserRole = "admin" | "user";
type AdminTab = "users" | "categories";

function compareAlpha(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base" });
}

const Admin = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>("users");

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [errorUsers, setErrorUsers] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [pendingRoleChanges, setPendingRoleChanges] = useState<Record<number, UserRole>>({});
  const [pendingDeleteIds, setPendingDeleteIds] = useState<number[]>([]);
  const [searchText, setSearchText] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [errorCategories, setErrorCategories] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [categorySuccess, setCategorySuccess] = useState("");
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);

  useEffect(() => {
    void loadUsers();
    void loadCategories();
  }, []);

  const normalizedSearch = searchText.trim().toLowerCase();

  const unsavedCount = useMemo(() => {
    return Object.keys(pendingRoleChanges).length + pendingDeleteIds.length;
  }, [pendingRoleChanges, pendingDeleteIds]);

  const matchedUsers = useMemo(() => {
    if (!normalizedSearch) return [];

    return users
      .filter((user) => {
        const username = user.username.toLowerCase();
        const fullName = (user.full_name ?? "").toLowerCase();
        return username.includes(normalizedSearch) || fullName.includes(normalizedSearch);
      })
      .sort((a, b) => compareAlpha(a.username, b.username))
      .slice(0, 8);
  }, [users, normalizedSearch]);

  const visibleUsers = useMemo(() => {
    let filteredUsers: AdminUser[] = users;

    if (selectedUserId !== null) {
      filteredUsers = users.filter((user) => user.id === selectedUserId);
    } else if (normalizedSearch) {
      filteredUsers = users.filter((user) => {
        const username = user.username.toLowerCase();
        const fullName = (user.full_name ?? "").toLowerCase();
        const email = user.email.toLowerCase();
        return (
          username.includes(normalizedSearch) ||
          fullName.includes(normalizedSearch) ||
          email.includes(normalizedSearch)
        );
      });
    }

    return [...filteredUsers].sort((a, b) => compareAlpha(a.username, b.username));
  }, [users, normalizedSearch, selectedUserId]);

  const visibleCategories = useMemo(() => {
    return categories;
  }, [categories]);

  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      setErrorUsers("");
      const data = await getUsers();
      setUsers(data);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setErrorUsers(
          err.response?.data?.error || err.response?.data?.message || "Failed to load users."
        );
      } else {
        setErrorUsers("Failed to load users.");
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      setErrorCategories("");
      const data = await getUserCategories();
      setCategories(data);
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setErrorCategories(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to load categories."
        );
      } else {
        setErrorCategories("Failed to load categories.");
      }
    } finally {
      setLoadingCategories(false);
    }
  };

  const getEffectiveRole = (user: AdminUser): UserRole => {
    return pendingRoleChanges[user.id] ?? user.role;
  };

  const isPendingDelete = (userId: number) => {
    return pendingDeleteIds.includes(userId);
  };

  const toggleRole = (user: AdminUser) => {
    if (isPendingDelete(user.id)) return;

    const currentRole = getEffectiveRole(user);
    const nextRole: UserRole = currentRole === "admin" ? "user" : "admin";

    setPendingRoleChanges((prev) => {
      const originalRole = user.role;
      if (nextRole === originalRole) {
        const clone = { ...prev };
        delete clone[user.id];
        return clone;
      }
      return {
        ...prev,
        [user.id]: nextRole,
      };
    });
  };

  const markDeleteUser = (userId: number) => {
    setPendingDeleteIds((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    setPendingRoleChanges((prev) => {
      const clone = { ...prev };
      delete clone[userId];
      return clone;
    });
  };

  const undoDeleteUser = (userId: number) => {
    setPendingDeleteIds((prev) => prev.filter((id) => id !== userId));
  };

  const resetPendingChanges = () => {
    setPendingRoleChanges({});
    setPendingDeleteIds([]);
    setSaveError("");
    setSaveSuccess("");
  };

  const openSaveConfirm = () => {
    if (unsavedCount === 0 || isSaving) return;
    setIsConfirmOpen(true);
  };

  const closeSaveConfirm = () => {
    if (isSaving) return;
    setIsConfirmOpen(false);
  };

  const handleSaveUserChanges = async () => {
    if (unsavedCount === 0) {
      setSaveSuccess("No changes to save.");
      return;
    }

    try {
      setIsConfirmOpen(false);
      setIsSaving(true);
      setSaveError("");
      setSaveSuccess("");

      await saveUserChanges({
        updates: Object.entries(pendingRoleChanges).map(([id, role]) => ({
          id: Number(id),
          role,
        })),
        deleteIds: pendingDeleteIds,
      });

      await loadUsers();
      setPendingRoleChanges({});
      setPendingDeleteIds([]);
      setSaveSuccess("User changes saved successfully.");
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setSaveError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to save user changes."
        );
      } else {
        setSaveError("Failed to save user changes.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = categoryName.trim();
    if (!trimmedName) {
      setCategoryError("Category name is required.");
      setCategorySuccess("");
      return;
    }

    try {
      setIsAddingCategory(true);
      setCategoryError("");
      setCategorySuccess("");

      const result = await addUserCategory(trimmedName);
      if (result.data) {
        setCategories((prev) => {
          const exists = prev.some(
            (item) => item.name.toLowerCase() === result.data!.name.toLowerCase()
          );
          if (exists) return prev;
          return [...prev, result.data!].sort((a, b) => a.id - b.id);
        });
      } else {
        await loadCategories();
      }

      setCategoryName("");
      setCategorySuccess(result.message || "Category added.");
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setCategoryError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to add category."
        );
      } else {
        setCategoryError("Failed to add category.");
      }
      setCategorySuccess("");
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (category: AdminCategory) => {
    const isConfirmed = window.confirm(`Delete category "${category.name}"?`);
    if (!isConfirmed) return;

    try {
      setDeletingCategoryId(category.id);
      setCategoryError("");
      setCategorySuccess("");

      const result = await deleteUserCategory(category.id);
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
      setCategorySuccess(result.message || "Category deleted.");
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        setCategoryError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to delete category."
        );
      } else {
        setCategoryError("Failed to delete category.");
      }
      setCategorySuccess("");
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const handlePickSuggestion = (user: AdminUser) => {
    const pickedLabel = user.full_name ? `${user.username} (${user.full_name})` : user.username;

    setSearchText(pickedLabel);
    setSelectedUserId(user.id);
    setShowSuggestions(false);
  };

  const handleClearSearch = () => {
    setSearchText("");
    setSelectedUserId(null);
    setShowSuggestions(false);
  };

  return (
    <div className="space-y-6">
      <section className="surface-card page-enter rounded-3xl p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-200">Administration</p>
        <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">User Control Panel</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          Manage users and categories from one place.
        </p>
      </section>

      <section
        className="surface-card rounded-3xl p-5 sm:p-6 stagger-enter"
        style={{ animationDelay: "120ms" }}
      >
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-white">Management</h3>
          <div className="surface-strong inline-flex rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${
                activeTab === "users"
                  ? "bg-cyan-300/20 text-cyan-100"
                  : "text-slate-300 hover:bg-slate-100/10 hover:text-white"
              }`}
            >
              Manage Users
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("categories")}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${
                activeTab === "categories"
                  ? "bg-cyan-300/20 text-cyan-100"
                  : "text-slate-300 hover:bg-slate-100/10 hover:text-white"
              }`}
            >
              Manage Categories
            </button>
          </div>
        </div>

        {activeTab === "users" ? (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <h3 className="text-lg font-semibold text-white">Manage Users</h3>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <button
                  type="button"
                  onClick={resetPendingChanges}
                  disabled={isSaving || unsavedCount === 0}
                  className="btn-outline w-full disabled:opacity-50"
                >
                  Reset Changes
                </button>
                <button
                  type="button"
                  onClick={openSaveConfirm}
                  disabled={isSaving || unsavedCount === 0}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : `Save (${unsavedCount})`}
                </button>
              </div>
            </div>

            <div className="relative mb-5">
              <input
                type="text"
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setSelectedUserId(null);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matchedUsers.length > 0) {
                    e.preventDefault();
                    handlePickSuggestion(matchedUsers[0]);
                  }
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowSuggestions(false), 120);
                }}
                placeholder="Search by username, full name, or email..."
                className="input-modern pr-16"
              />

              {searchText && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Clear
                </button>
              )}

              {showSuggestions && searchText.trim() && matchedUsers.length > 0 && (
                <div className="surface-strong absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl p-1">
                  {matchedUsers.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handlePickSuggestion(user)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-100/10"
                    >
                      <span className="text-sm text-slate-100">
                        {user.full_name
                          ? `${user.username} (${user.full_name})`
                          : user.username}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.2em] text-cyan-200">
                        {user.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {saveSuccess && (
              <p className="mb-3 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                {saveSuccess}
              </p>
            )}
            {saveError && (
              <p className="mb-3 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {saveError}
              </p>
            )}
            {errorUsers && (
              <p className="mb-3 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {errorUsers}
              </p>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-300/20 bg-slate-950/55">
              {loadingUsers ? (
                <div className="p-6 text-sm text-slate-300">Loading users...</div>
              ) : (
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-slate-300/20 bg-slate-950/70 text-slate-200">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Username</th>
                      <th className="px-4 py-3">Full Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Created At</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleUsers.map((user) => {
                      const effectiveRole = getEffectiveRole(user);
                      const pendingDelete = isPendingDelete(user.id);
                      const isSelected = selectedUserId === user.id;

                      return (
                        <tr
                          key={user.id}
                          className={`border-b border-slate-300/10 ${
                            pendingDelete ? "opacity-45 line-through" : ""
                          } ${isSelected ? "bg-cyan-300/10" : ""}`}
                        >
                          <td className="px-4 py-3">{user.id}</td>
                          <td className="px-4 py-3 font-semibold text-slate-100">
                            {user.username}
                          </td>
                          <td className="px-4 py-3">{user.full_name ?? "-"}</td>
                          <td className="px-4 py-3 text-slate-300">{user.email}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs uppercase tracking-[0.18em] ${
                                effectiveRole === "admin"
                                  ? "bg-cyan-300/20 text-cyan-100"
                                  : "bg-emerald-300/20 text-emerald-100"
                              }`}
                            >
                              {effectiveRole}
                            </span>
                          </td>
                          <td className="px-4 py-3">{user.created_at}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              {pendingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => undoDeleteUser(user.id)}
                                  className="btn-outline text-xs"
                                >
                                  Undo
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => toggleRole(user)}
                                    className="btn-outline text-xs"
                                  >
                                    Toggle Role
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => markDeleteUser(user.id)}
                                    className="rounded-full border border-rose-300/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {!loadingUsers && visibleUsers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <h3 className="text-lg font-semibold text-white">Manage Categories</h3>
              <button
                type="button"
                onClick={() => {
                  void loadCategories();
                }}
                disabled={loadingCategories || isAddingCategory || deletingCategoryId !== null}
                className="btn-outline w-full sm:w-auto disabled:opacity-50"
              >
                {loadingCategories ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="mb-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Enter new category name"
                className="input-modern"
              />
              <button
                type="submit"
                disabled={isAddingCategory}
                className="btn-primary w-full sm:w-auto disabled:opacity-50"
              >
                {isAddingCategory ? "Adding..." : "Add Category"}
              </button>
            </form>

            {categorySuccess && (
              <p className="mb-3 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                {categorySuccess}
              </p>
            )}
            {categoryError && (
              <p className="mb-3 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {categoryError}
              </p>
            )}
            {errorCategories && (
              <p className="mb-3 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {errorCategories}
              </p>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-300/20 bg-slate-950/55">
              {loadingCategories ? (
                <div className="p-6 text-sm text-slate-300">Loading categories...</div>
              ) : (
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-slate-300/20 bg-slate-950/70 text-slate-200">
                    <tr>
                      <th className="px-4 py-3 pl-6">ID</th>
                      <th className="px-4 py-3 text-center">Category Name</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCategories.map((category) => (
                      <tr key={category.id} className="border-b border-slate-300/10">
                        <td className="px-4 py-3 pl-6">{category.id}</td>
                        <td className="px-4 py-3 text-center font-semibold text-slate-100">{category.name}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              void handleDeleteCategory(category);
                            }}
                            disabled={deletingCategoryId === category.id}
                            className="rounded-full border border-rose-300/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            {deletingCategoryId === category.id ? "Deleting..." : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!loadingCategories && visibleCategories.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                          No categories found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </section>

      {isConfirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="surface-strong w-full rounded-t-3xl p-5 page-enter sm:max-w-sm sm:rounded-3xl">
            <h4 className="text-lg font-semibold text-white">Confirm Save</h4>
            <p className="mt-2 text-sm text-slate-300">
              Apply all pending role updates and user deletions now?
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={closeSaveConfirm}
                disabled={isSaving}
                className="btn-outline w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleSaveUserChanges();
                }}
                disabled={isSaving}
                className="btn-primary w-full sm:w-auto"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
