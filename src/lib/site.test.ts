import { afterEach, describe, expect, it } from "vitest";
import { whatsappGroupUrl } from "./site";

describe("whatsappGroupUrl", () => {
  afterEach(() => {
    delete process.env.WHATSAPP_GROUP_URL;
  });

  it("accepts WhatsApp invite links only", () => {
    process.env.WHATSAPP_GROUP_URL = " https://chat.whatsapp.com/AbCdEf123 ";
    expect(whatsappGroupUrl()).toBe("https://chat.whatsapp.com/AbCdEf123");
    process.env.WHATSAPP_GROUP_URL = "https://evil.example/chat.whatsapp.com";
    expect(whatsappGroupUrl()).toBeNull();
    process.env.WHATSAPP_GROUP_URL = "http://chat.whatsapp.com/x";
    expect(whatsappGroupUrl()).toBeNull();
  });

  it("is hidden when not set", () => {
    expect(whatsappGroupUrl()).toBeNull();
  });
});
