import { AppError } from "./client";
import { core, type CoreSchemas } from "./core";

export type User = CoreSchemas["UserResponse"];
export type UserSortField = CoreSchemas["UserSortField"];
export type SortOrder = CoreSchemas["OrderField"];

export const userApi = {
  getMe: () => core.get("/api/v1/user/me/"),

  updateMe: (body: CoreSchemas["UserUpdateRequest"]) =>
    core.patch("/api/v1/user/me/", { body }),

  deleteMe: () => core.delete("/api/v1/user/me/"),

  /** Null means that the person has not asked for a copy, or that it is deleted already. */
  getDataExport: () =>
    core.get("/api/v1/user/me/data-export").catch((error: unknown) => {
      if (
        error instanceof AppError &&
        error.errorCode === "DATA_EXPORT_NOT_FOUND"
      )
        return null;
      throw error;
    }),

  requestDataExport: () => core.post("/api/v1/user/me/data-export"),

  /** The address works for a few minutes and without a sign-in, so it is never stored. */
  createDataExportLink: () => core.post("/api/v1/user/me/data-export/link"),

  listUsers: (query: {
    page?: number;
    limit?: number;
    filter_by_name?: string;
    sort_by?: UserSortField;
    order_by?: SortOrder;
  }) => core.get("/api/v1/users", { query }),

  updateUser: (userId: string, body: CoreSchemas["AdminUserUpdateRequest"]) =>
    core.patch("/api/v1/user/{user_id}", { path: { user_id: userId }, body }),
};
