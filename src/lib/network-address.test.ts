import { describe, expect, it } from "vitest";
import { isInternalHostname, isPublicAddress } from "./network-address";

describe("isPublicAddress", () => {
  it("allows public IPv4 and IPv6 addresses", () => {
    for (const address of [
      "8.8.8.8",
      "23.227.38.65",
      "104.16.0.1",
      "2606:4700::1111",
      "2404:6800:4009::200e",
      "64:ff9b::17e3:2620", // NAT64 for 23.227.38.32 (a Shopify store on an IPv6-only network)
      "64:ff9b::23.227.38.32",
      "64:ff9b:0:0:0:0:17e3:2620",
    ]) {
      expect(isPublicAddress(address), address).toBe(true);
    }
  });

  it("blocks this machine, private networks, cloud metadata and other special ranges", () => {
    for (const address of [
      "127.0.0.1",
      "127.8.9.10",
      "0.0.0.0",
      "10.1.2.3",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "198.18.0.1",
      "224.0.0.1",
      "255.255.255.255",
      "::1",
      "::",
      "fd00::1",
      "fe80::1",
      "[::1]",
      "fe80::1%eth0",
      "ff02::1",
    ]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
  });

  it("blocks IPv6 forms that hide an IPv4 address", () => {
    for (const address of [
      "::ffff:127.0.0.1",
      "::ffff:7f00:1",
      "::ffff:10.0.0.1",
      "64:ff9b::a00:1", // NAT64 for 10.0.0.1
      "64:ff9b::7f00:1", // NAT64 for 127.0.0.1
      "64:ff9b::169.254.169.254",
      "64:ff9b::",
      "64:ff9b:1::a00:1",
      "2002:7f00:1::1",
    ]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
  });

  it("refuses things that aren't addresses", () => {
    expect(isPublicAddress("example.com")).toBe(false);
    expect(isPublicAddress("")).toBe(false);
  });
});

describe("isInternalHostname", () => {
  it("spots local and internal names", () => {
    for (const host of [
      "localhost",
      "LOCALHOST",
      "api.localhost",
      "printer.local",
      "db.internal",
      "redis",
      "metadata",
    ]) {
      expect(isInternalHostname(host), host).toBe(true);
    }
  });

  it("lets normal shop domains through", () => {
    for (const host of [
      "glowlabs.in",
      "www.amazon.in",
      "shop.example.co.uk",
      "localhost-shop.com",
    ]) {
      expect(isInternalHostname(host), host).toBe(false);
    }
  });
});
