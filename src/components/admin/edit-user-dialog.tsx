"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormField } from "@/components/common/form-field";
import { InlineError } from "@/components/common/inline-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { userApi, type User } from "@/lib/api/user";
import { queryKeys } from "@/lib/query-keys";
import { profileSchema, type ProfileFormValues } from "@/lib/validations/auth";

interface EditUserDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listParams: object;
}

export function EditUserDialog({ user, open, onOpenChange, listParams }: EditUserDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        first_name: user.first_name,
        second_name: user.second_name,
        email: user.email,
        phone_number: user.phone_number,
      });
    }
  }, [user, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: ProfileFormValues) => userApi.updateUser(user!.id, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.users(listParams) });
      onOpenChange(false);
    },
  });

  const onSubmit = (values: ProfileFormValues) => updateMutation.mutate(values);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
          <DialogDescription>
            Update profile for @{user?.username}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="edit_first_name"
              label="auth.firstName"
              error={errors.first_name}
              {...register("first_name")}
            />
            <FormField
              id="edit_second_name"
              label="auth.lastName"
              error={errors.second_name}
              {...register("second_name")}
            />
          </div>
          <FormField
            id="edit_email"
            label="auth.email"
            type="email"
            error={errors.email}
            {...register("email")}
          />
          <FormField
            id="edit_phone"
            label="auth.phone"
            error={errors.phone_number}
            {...register("phone_number")}
          />
          {updateMutation.isError && <InlineError error={updateMutation.error} />}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
