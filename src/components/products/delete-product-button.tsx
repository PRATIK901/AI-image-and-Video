"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { appHref } from "@config/app";
import { deleteProduct } from "@/app/(dashboard)/app/products/actions";
import { goBack } from "@/components/motion/page-transition";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeOptimistically } from "@/lib/optimistic-removals";

/**
 * "Delete" with a confirmation. Optimistic: the product list opens at once without the product;
 * if the delete fails, it comes back with a message.
 */
export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function confirm() {
    setOpen(false);
    router.push(appHref("products"), { transitionTypes: goBack });
    const result = await removeOptimistically(productId, () => deleteProduct(productId));
    if ("error" in result) {
      toast.error(`“${productName}” wasn't deleted. ${result.error}`);
    } else {
      toast.success(`“${productName}” deleted.`);
      router.refresh();
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Trash2Icon aria-hidden />
        Delete
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{productName}”?</DialogTitle>
            <DialogDescription>
              Its details and photos are deleted. Ads you already made from it keep their files.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={confirm}>
              Delete product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
