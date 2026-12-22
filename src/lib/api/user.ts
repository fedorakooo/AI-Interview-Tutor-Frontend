import { core, type CoreSchemas } from "./core";

export type User = CoreSchemas["UserResponse"];
export type UserSortField = CoreSchemas["UserSortField"];
export type SortOrder = CoreSchemas["OrderField"];

export const userApi = {
  getMe: () => core.get("/api/v1/user/me/"),

  updateMe: (body: CoreSchemas["UserUpdateRequest"]) => core.patch("/api/v1/user/me/", { body }),

  deleteMe: () => core.delete("/api/v1/user/me/"),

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
