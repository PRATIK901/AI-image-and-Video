import { BlockList, isIP } from "node:net";

// Which addresses our server may connect to when it fetches a page the user gave us.
// Blocks everything that isn't the public internet (SSRF protection): this machine, private
// networks, cloud metadata (169.254.169.254), carrier NAT, test ranges, multicast, and 6to4.
// IPv6 forms that carry an IPv4 address are judged by that IPv4 address:
// - IPv4-mapped (::ffff:127.0.0.1): Node's BlockList checks them against the IPv4 rules (an
//   "::ffff:0:0/96" rule would match every IPv4 address)
// - NAT64 (64:ff9b::/96): IPv6-only networks (e.g. many Indian mobile networks) answer DNS with
//   64:ff9b::<IPv4>, so 64:ff9b::17e3:2620 is the public 23.227.38.32 but 64:ff9b::7f00:1 is
//   this machine

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // this machine
  ["169.254.0.0", 16], // link-local, cloud metadata
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // 6to4 relay
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128], // unspecified
  ["::1", 128], // this machine
  ["64:ff9b:1::", 48], // local-use NAT64 (where the IPv4 part sits varies)
  ["100::", 64], // discard
  ["2001::", 23], // IETF special purpose (Teredo, …)
  ["2001:db8::", 32], // documentation
  ["2002::", 16], // 6to4
  ["fc00::", 7], // unique local (private)
  ["fe80::", 10], // link-local
  ["fec0::", 10], // old site-local
  ["ff00::", 8], // multicast
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

const nat64 = new BlockList();
nat64.addSubnet("64:ff9b::", 96, "ipv6");

/** The 8 16-bit words of a valid IPv6 address ("::" filled in, a dotted IPv4 tail converted). */
function ipv6Words(address: string) {
  const dotted = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(address);
  const text = dotted
    ? `${address.slice(0, dotted.index)}${((+dotted[1] << 8) | +dotted[2]).toString(16)}:${((+dotted[3] << 8) | +dotted[4]).toString(16)}`
    : address;
  const [head, tail] = text.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const middle = tail === undefined ? [] : Array<string>(8 - start.length - end.length).fill("0");
  return [...start, ...middle, ...end].map((word) => parseInt(word, 16));
}

/** True if `address` (an IPv4 or IPv6 address) is on the public internet. */
export function isPublicAddress(address: string): boolean {
  const plain = address.replace(/^\[|\]$/g, "").replace(/%.*$/, ""); // [::1], fe80::1%eth0
  const version = isIP(plain);
  if (version === 0) return false;
  if (version === 6 && nat64.check(plain, "ipv6")) {
    const words = ipv6Words(plain);
    return isPublicAddress(
      [words[6] >> 8, words[6] & 255, words[7] >> 8, words[7] & 255].join("."),
    );
  }
  return !blocked.check(plain, version === 4 ? "ipv4" : "ipv6");
}

/** Host names that never point to the public internet. */
export function isInternalHostname(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    host === "localhost" ||
    /\.(localhost|local|internal|intranet|lan|home|corp|localdomain)$/.test(host) ||
    !host.includes(".") // single names like "redis" or "metadata"
  );
}
