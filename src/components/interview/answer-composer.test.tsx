import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n/provider";
import {
  initialConversation,
  type ConversationState,
} from "@/lib/interview/conversation";
import { AnswerComposer } from "./answer-composer";

function setup(overrides: Partial<ConversationState> = {}) {
  const state: ConversationState = {
    ...initialConversation,
    connection: "online",
    entries: [
      {
        kind: "interviewer",
        key: "q",
        eventId: null,
        seq: 1,
        text: "Question",
      },
    ],
    ...overrides,
  };
  const connection = {
    answer: vi.fn().mockReturnValue(true),
    requestHint: vi.fn(),
    skip: vi.fn(),
    restoreUndelivered: vi.fn(),
  };
  const compose = (current: ConversationState) => (
    <I18nProvider>
      <AnswerComposer state={current} connection={connection} language="en" />
    </I18nProvider>
  );
  const { rerender } = render(compose(state));
  const field = screen.getByRole("textbox");
  const button = (name: string) => screen.getByRole("button", { name });
  return {
    connection,
    field,
    send: button("Send"),
    skip: button("I don't know, next"),
    hint: button("Hint"),
    type: (value: string) => fireEvent.change(field, { target: { value } }),
    restore: () => fireEvent.click(button("Put it back into the answer field")),
    update: (next: Partial<ConversationState>) =>
      rerender(compose({ ...state, ...next })),
  };
}

it("keeps a rejected draft and clears it only when the connection accepts it", () => {
  const { type, send, field, connection } = setup();
  type("  draft  ");
  connection.answer.mockReturnValueOnce(false);
  fireEvent.click(send);
  expect(field).toHaveValue("  draft  ");
  fireEvent.keyDown(field, { key: "Enter", metaKey: true });
  expect(connection.answer).toHaveBeenLastCalledWith("draft");
  expect(field).toHaveValue("");
});

it("allows offline editing and sends the restored text only on request", () => {
  const { type, restore, update, connection, field, send, skip, hint } = setup({
    connection: "lost",
    undelivered: "First",
  });
  expect(field).toBeEnabled();
  type("Second");
  restore();
  expect(connection.restoreUndelivered).toHaveBeenCalledOnce();
  expect(field).toHaveValue("First\nSecond");
  for (const control of [send, skip, hint]) expect(control).toBeDisabled();
  fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });
  expect(connection.answer).not.toHaveBeenCalled();
  update({ connection: "online", undelivered: null });
  expect(hint).toBeDisabled();
  expect(skip).toBeEnabled();
  fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });
  expect(connection.answer).toHaveBeenCalledExactlyOnceWith("First\nSecond");
});

it("retains both texts but blocks oversized restored answers until edited", () => {
  const { type, restore, field, connection, send } = setup({
    undelivered: "A",
  });
  const draft = "b".repeat(8000);
  type(draft);
  restore();
  expect(field).toHaveValue("A\n" + draft);
  expect(send).toBeDisabled();
  expect(field).toHaveAttribute("aria-invalid", "true");
  fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });
  expect(connection.answer).not.toHaveBeenCalled();
  type(draft);
  fireEvent.click(send);
  expect(connection.answer).toHaveBeenCalledExactlyOnceWith(draft);
});

it("blocks blank and ending submissions", () => {
  const { type, send, skip, update, field, connection } = setup();
  type("   ");
  expect(send).toBeDisabled();
  type("Draft");
  update({ isEnding: true });
  expect(send).toBeDisabled();
  expect(skip).toBeDisabled();
  fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });
  expect(connection.answer).not.toHaveBeenCalled();
});
