import * as Notifications from "expo-notifications";

import { requestNotificationPermission } from "@/lib/notifications/permissions";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { DEFAULT: 3 },
}));

const mocked = jest.mocked(Notifications);

beforeEach(() => jest.clearAllMocks());

describe("requestNotificationPermission", () => {
  it("não pede de novo quando já foi concedida", async () => {
    mocked.getPermissionsAsync.mockResolvedValueOnce({ granted: true } as never);

    await expect(requestNotificationPermission()).resolves.toBe(true);
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("retorna o resultado do pedido", async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    mocked.requestPermissionsAsync.mockResolvedValueOnce({ granted: true } as never);
    await expect(requestNotificationPermission()).resolves.toBe(true);

    mocked.requestPermissionsAsync.mockResolvedValueOnce({ granted: false } as never);
    await expect(requestNotificationPermission()).resolves.toBe(false);
  });

  it("retorna false se o módulo falhar", async () => {
    mocked.getPermissionsAsync.mockRejectedValueOnce(new Error("indisponível"));

    await expect(requestNotificationPermission()).resolves.toBe(false);
  });
});
