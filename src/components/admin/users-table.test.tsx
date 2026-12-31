import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderInWorkspace } from "@/test/workspace";
import { UsersTable } from "./users-table";

afterEach(() => vi.unstubAllGlobals());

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

const DEBOUNCE_MS = 300;

async function renderUsers(total: number) {
  const { requests } = renderInWorkspace(<UsersTable />, {
    routes: (request) => (request.includes("/users?") ? { users: [ROBIN], total } : null),
  });
  const getLastQuery = () => new URL(requests.at(-1)?.split(" ")[1] ?? "").searchParams;
  await screen.findByText("@robin");
  // The empty search also sets the first page after the pause.
  await act(() => new Promise((resolve) => setTimeout(resolve, DEBOUNCE_MS)));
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
