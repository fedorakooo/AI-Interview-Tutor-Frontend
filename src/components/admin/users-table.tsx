"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ErrorState } from "@/components/common/states";
import { EditUserDialog } from "@/components/admin/edit-user-dialog";
import { userApi, type SortOrder, type User, type UserSortField } from "@/lib/api/user";
import { queryKeys } from "@/lib/query-keys";

const PAGE_SIZE = 10;

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(iso));
}

export function UsersTable() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<UserSortField>("created_at");
  const [orderBy, setOrderBy] = useState<SortOrder>("DESC");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const listParams = {
    page,
    limit: PAGE_SIZE,
    filter_by_name: debouncedSearch || undefined,
    sort_by: sortBy,
    order_by: orderBy,
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.admin.users(listParams),
    queryFn: () => userApi.listUsers(listParams),
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const openEdit = (user: User) => {
    setSelectedUser(user);
    setEditOpen(true);
  };

  return (
    <div className="space-y-4">
      <UserFilters
        search={search}
        sortBy={sortBy}
        orderBy={orderBy}
        onSearch={setSearch}
        onSortBy={setSortBy}
        onOrderBy={setOrderBy}
      />

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <UserRows users={data?.users ?? []} onEdit={openEdit} />

          <Pagination
            page={page}
            totalPages={totalPages}
            totalUsers={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}

      <EditUserDialog
        user={selectedUser}
        open={editOpen}
        onOpenChange={setEditOpen}
        listParams={listParams}
      />
    </div>
  );
}

function UserFilters({
  search,
  sortBy,
  orderBy,
  onSearch,
  onSortBy,
  onOrderBy,
}: {
  search: string;
  sortBy: UserSortField;
  orderBy: SortOrder;
  onSearch: (search: string) => void;
  onSortBy: (sortBy: UserSortField) => void;
  onOrderBy: (orderBy: SortOrder) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search by name"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex gap-2">
        <Select value={sortBy} onValueChange={(v) => onSortBy(v as UserSortField)}>
          <SelectTrigger className="w-[140px]" aria-label="Sort by">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="created_at">Created</SelectItem>
            <SelectItem value="first_name">First name</SelectItem>
            <SelectItem value="second_name">Last name</SelectItem>
            <SelectItem value="username">Username</SelectItem>
          </SelectContent>
        </Select>

        <Select value={orderBy} onValueChange={(v) => onOrderBy(v as SortOrder)}>
          <SelectTrigger className="w-[110px]" aria-label="Sort order">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ASC">Asc</SelectItem>
            <SelectItem value="DESC">Desc</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function UserRows({ users, onEdit }: { users: User[]; onEdit: (user: User) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Username</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Created</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              {user.first_name} {user.second_name}
            </TableCell>
            <TableCell>@{user.username}</TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>
              <Badge variant="outline">{user.role}</Badge>
            </TableCell>
            <TableCell>{formatDate(user.created_at)}</TableCell>
            <TableCell className="text-right">
              <Button variant="outline" size="sm" onClick={() => onEdit(user)}>
                Edit
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Pagination({
  page,
  totalPages,
  totalUsers,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalUsers: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        {totalUsers} user{totalUsers === 1 ? "" : "s"} total
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <span className="flex items-center px-2 text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
