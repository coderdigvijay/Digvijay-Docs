import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL, type Role } from "@/modules/documents/types";


export function RoleBadge({ role }: { role: Role }) {
  return (
    <Badge variant={role === "OWNER" ? "secondary" : "outline"} aria-label={`Your role: ${ROLE_LABEL[role]}`}>
      {ROLE_LABEL[role]}
    </Badge>
  );
}
