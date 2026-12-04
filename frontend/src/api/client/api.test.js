import useStore from "@/store/useStore";

import { apiRequest } from "./api";
import { clearLocalSession } from "./session";

jest.mock("./session", () => ({ clearLocalSession: jest.fn() }));

const respond = (status, body) =>
  Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(body ? JSON.stringify(body) : "") });

describe("apiRequest", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    useStore.setState({ isAuthenticated: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("clears the local session on 401", async () => {
    global.fetch = jest.fn(() => respond(401, { error: "unauthorized" }));
    await expect(apiRequest("/me")).rejects.toMatchObject({ status: 401, code: "unauthorized" });
    expect(clearLocalSession).toHaveBeenCalledTimes(1);
  });

  it("does not clear again when already logged out", async () => {
    useStore.setState({ isAuthenticated: false });
    global.fetch = jest.fn(() => respond(401, { error: "unauthorized" }));
    await expect(apiRequest("/me")).rejects.toMatchObject({ status: 401 });
    expect(clearLocalSession).not.toHaveBeenCalled();
  });

  it("keeps the session on other errors", async () => {
    global.fetch = jest.fn(() => respond(409, { error: "task_already_active" }));
    await expect(apiRequest("/runs")).rejects.toMatchObject({ status: 409, code: "task_already_active" });
    expect(clearLocalSession).not.toHaveBeenCalled();
  });
});
