import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderInWorkspace } from "@/test/workspace";
import { CvUpload } from "./cv-upload";

afterEach(() => vi.unstubAllGlobals());

it("takes a dropped file, and the browser does not leave the page for it", async () => {
  const { requests } = renderInWorkspace(<CvUpload />, {
    routes: (request) =>
      request.endsWith("/consents")
        ? [
            {
              kind: "cv_ai_provider",
              document_version: "1",
              accepted_at: "2026-12-01T10:00:00Z",
            },
          ]
        : null,
  });
  const target = await screen.findByText("Upload a CV");
  // fireEvent returns false when the page took the event over from the browser.
  expect(fireEvent.dragOver(target)).toBe(false);
  const wrong = new File(["text"], "notes.txt", { type: "text/plain" });
  expect(fireEvent.drop(target, { dataTransfer: { files: [wrong] } })).toBe(
    false,
  );
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(requests.filter((request) => request.startsWith("POST"))).toHaveLength(
    0,
  );

  const file = new File(["%PDF-1.4"], "resume.pdf", {
    type: "application/pdf",
  });
  fireEvent.drop(target, { dataTransfer: { files: [file] } });
  await waitFor(() => expect(requests).toContain("POST /cvs"));
});
