"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

interface BlockedUserModalProps {
  open: boolean;
  onLogout: () => void;
}

export function BlockedUserModal({ open, onLogout }: BlockedUserModalProps) {
  const { t } = useI18n();
  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("blocked.title")}</DialogTitle>
          <DialogDescription>{t("blocked.body")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onLogout}>{t("nav.logout")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
