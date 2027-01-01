import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { userApi, type SortOrder, type UserSortField } from "@/lib/api/user";
import { queryKeys } from "@/lib/query-keys";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

type UserListOptions = {
  page: number;
  filter_by_name?: string;
  sort_by: UserSortField;
  order_by: SortOrder;
};

export function useUsersTable() {
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<UserListOptions>({
    page: 1,
    sort_by: "created_at",
    order_by: "DESC",
  });
  const name = search.trim() || undefined;

  useEffect(() => {
    if (name === options.filter_by_name) return;
    const timer = setTimeout(() => {
      setOptions((current) => ({ ...current, filter_by_name: name, page: 1 }));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [name, options.filter_by_name]);

  const listParams = { ...options, limit: PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.admin.users(listParams),
    queryFn: () => userApi.listUsers(listParams),
  });
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? 0) / PAGE_SIZE));

  // Editing a name can remove the last matching user from this page.
  if (query.isSuccess && !query.isFetching && options.page > totalPages) {
    setOptions({ ...options, page: totalPages });
  }

  return {
    query,
    listParams,
    search,
    setSearch,
    totalPages,
    setPage: (page: number) => setOptions((current) => ({ ...current, page })),
    setSortBy: (sort_by: UserSortField) =>
      setOptions((current) => ({ ...current, sort_by, page: 1 })),
    setOrderBy: (order_by: SortOrder) =>
      setOptions((current) => ({ ...current, order_by, page: 1 })),
  };
}
