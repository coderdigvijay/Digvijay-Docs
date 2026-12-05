import { describe, expect, it } from "vitest";
import { canEdit, canRead, isOwner, roleFor, type ShareGrant } from "./index";

const doc = { ownerId: "owner" };
const shares: ShareGrant[] = [
  { userId: "editor", role: "EDITOR" },
  { userId: "viewer", role: "VIEWER" },
];

// Mirrors the access matrix: read / edit / share / delete (share and delete are both isOwner).
const matrix = [
  { user: "owner", role: "OWNER", read: true, edit: true, share: true, del: true },
  { user: "editor", role: "EDITOR", read: true, edit: true, share: false, del: false },
  { user: "viewer", role: "VIEWER", read: true, edit: false, share: false, del: false },
  { user: "stranger", role: null, read: false, edit: false, share: false, del: false },
] as const;

describe("permissions matrix", () => {
  for (const row of matrix) {
    describe(row.user, () => {
      const role = roleFor(row.user, doc, shares);
      it(`has role ${row.role}`, () => expect(role).toBe(row.role));
      it(`read=${row.read}`, () => expect(canRead(role)).toBe(row.read));
      it(`edit=${row.edit}`, () => expect(canEdit(role)).toBe(row.edit));
      it(`share=${row.share}`, () => expect(isOwner(role)).toBe(row.share));
      it(`delete=${row.del}`, () => expect(isOwner(role)).toBe(row.del));
    });
  }

  it("ownership wins over a share row for the owner", () => {
    expect(roleFor("owner", doc, [{ userId: "owner", role: "VIEWER" }])).toBe("OWNER");
  });
});
