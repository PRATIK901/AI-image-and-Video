"use client";

import { SendIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { sendTestEmail } from "@/app/admin/emails/actions";
import { Button } from "@/components/ui/button";

/** "Send me a test" on /admin/emails. */
export function SendTestEmail({ template }: { template: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await sendTestEmail(template);
          if ("error" in result) toast.error(result.error);
          else toast.success(result.ok);
        })
      }
    >
      <SendIcon aria-hidden />
      Send me a test
    </Button>
  );
}
