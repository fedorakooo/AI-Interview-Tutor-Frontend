"use client";

import { useState } from "react";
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
import type { User, UserSortField, SortOrder } from "@/lib/api/user";
import { useUsersTable } from "./use-users-table";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(iso));
}

export function UsersTable() {
  const { query, listParams, search, setSearch, totalPages, setPage, setSortBy, setOrderBy } = useUsersTable();
  const { page, sort_by: sortBy, order_by: orderBy } = listParams;
  const { data, isLoading, isError, error, refetch } = query;
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editOpen, setEditOpen] = useState(false);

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
          maxLength={100}
          onChange={(e) => onSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex gap-2">
        <Select value={sortBy} onValueChange={(value) => value && onSortBy(value)}>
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

        <Select value={orderBy} onValueChange={(value) => value && onOrderBy(value)}>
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
