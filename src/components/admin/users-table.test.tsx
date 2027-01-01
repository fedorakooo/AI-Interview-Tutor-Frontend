import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/query-keys";
import { renderInWorkspace } from "@/test/workspace";
import { UsersTable } from "./users-table";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function userQuery(request: string) {
  return new URL(request.slice(request.indexOf(" ") + 1)).searchParams;
}

const ROBIN = {
  id: "user",
  first_name: "Robin",
  second_name: "Example",
  username: "robin",
  email: "robin@example.com",
  phone_number: "+15550000000",
  role: "USER",
  created_at: "2026-12-01T10:00:00Z",
};

async function renderUsers(total: number) {
  const { requests } = renderInWorkspace(<UsersTable />, {
    routes: (request) => (request.includes("/users?") ? { users: [ROBIN], total } : null),
  });
  const getLastQuery = () => userQuery(requests.at(-1) ?? "");
  await screen.findByText("@robin");
  return { getLastQuery };
}

it("shows the users and the pages", async () => {
  await renderUsers(11);
  expect(screen.getByText("@robin")).toBeVisible();
  expect(screen.getByText("11 users total")).toBeVisible();
  expect(screen.getByText("Page 1 of 2")).toBeVisible();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(await screen.findByText("Page 2 of 2")).toBeVisible();
  await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeDisabled());
});

it("goes back to the first page after a search", async () => {
  const { getLastQuery } = await renderUsers(11);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() => expect(getLastQuery().get("page")).toBe("2"));
  fireEvent.change(screen.getByRole("textbox", { name: "Search by name" }), {
    target: { value: "Robin" },
  });
  await waitFor(() => expect(getLastQuery().get("filter_by_name")).toBe("Robin"));
  expect(getLastQuery().get("page")).toBe("1");
  expect(getLastQuery().get("sort_by")).toBe("created_at");
  expect(getLastQuery().get("order_by")).toBe("DESC");
});

it("opens the chosen user", async () => {
  await renderUsers(1);
  expect(screen.getByText("1 user total")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  expect(await screen.findByText("Update profile for @robin")).toBeVisible();
});

async function tick(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function setupFilters() {
  vi.useFakeTimers();
  const { requests } = renderInWorkspace(<UsersTable />, {
    routes: () => ({ users: [ROBIN], total: 25 }),
  });
  const lastQuery = () => userQuery(requests.at(-1) ?? "");
  await tick(1);
  const search = screen.getByRole("textbox", { name: "Search by name" });
  const type = (value: string) => fireEvent.change(search, { target: { value } });
  const next = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await tick(1);
  };
  return { requests, search, type, next, lastQuery };
}

it("keeps a quick page change on mount and ignores a blank filter", async () => {
  const { next, type, requests, search } = await setupFilters();
  await next();
  await tick(300);
  expect(screen.getByText("Page 2 of 3")).toBeVisible();
  type("   ");
  await tick(300);
  expect(requests).toHaveLength(2);
  expect(screen.getByText("Page 2 of 3")).toBeVisible();
  expect(search).toHaveAttribute("maxlength", "100");
});

it("applies only the final trimmed name and resets the page in the same request", async () => {
  const { next, type, requests, lastQuery } = await setupFilters();
  await next();
  type("A");
  await tick(200);
  type("  Alex  ");
  await tick(299);
  expect(requests).toHaveLength(2);
  await tick(1);
  expect(requests).toHaveLength(3);
  expect(lastQuery().get("page")).toBe("1");
  expect(lastQuery().get("filter_by_name")).toBe("Alex");
  await tick(1);
  await next();
  type("Alex");
  await tick(300);
  expect(screen.getByText("Page 2 of 3")).toBeVisible();
  type("");
  await tick(300);
  expect(lastQuery().get("page")).toBe("1");
  expect(lastQuery().has("filter_by_name")).toBe(false);
});

it.each([
  ["Sort by", "Username", "username", "DESC"],
  ["Sort order", "Asc", "created_at", "ASC"],
])("returns to the first filtered page after changing %s", async (label, option, sort, order) => {
  const { next, type, lastQuery } = await setupFilters();
  type("Alex");
  await tick(300);
  await tick(1);
  await next();
  fireEvent.click(screen.getByRole("combobox", { name: label }));
  const item = screen.getByRole("option", { name: option });
  fireEvent.pointerDown(item, { pointerType: "mouse" });
  fireEvent.click(item);
  expect(lastQuery().get("sort_by")).toBe(sort);
  expect(lastQuery().get("order_by")).toBe(order);
  expect(lastQuery().get("page")).toBe("1");
  expect(lastQuery().get("filter_by_name")).toBe("Alex");
});

it("refreshes other user lists and returns from a vanished last page after an edit", async () => {
  let edited = false;
  const { client, requests } = renderInWorkspace(<UsersTable />, {
    routes: (request) => {
      if (request.startsWith("PATCH ")) {
        edited = true;
        return { ...ROBIN, first_name: "Alex" };
      }
      const page = userQuery(request).get("page");
      if (edited && page === "2") return { users: [], total: 10 };
      return { users: [ROBIN], total: edited ? 10 : 11 };
    },
  });
  const otherList = queryKeys.admin.users({ page: 1, filter_by_name: "Alex" });
  client.setQueryData(otherList, { users: [], total: 0 });
  await screen.findByText("Page 1 of 2");
  fireEvent.change(screen.getByRole("textbox", { name: "Search by name" }), {
    target: { value: "Robin" },
  });
  await waitFor(() => expect(requests.at(-1)).toContain("filter_by_name=Robin"));
  await screen.findByText("Page 1 of 2");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText("Page 2 of 2");
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(await dialog.findByDisplayValue("Robin"), { target: { value: "Alex" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(edited).toBe(true));
  await waitFor(() => expect(client.getQueryState(otherList)?.isInvalidated).toBe(true));
  expect(await screen.findByText("Page 1 of 1")).toBeVisible();
  expect(screen.getByText("10 users total")).toBeVisible();
  expect(requests.at(-1)).toContain("filter_by_name=Robin");
});
