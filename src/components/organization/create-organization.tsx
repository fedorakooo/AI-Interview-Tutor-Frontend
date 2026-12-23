"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";
import { errorMessage } from "@/lib/utils/error-message";
import { organizationSchema, type OrganizationFormValues } from "@/lib/validations/organization";
import { useCreateOrganization } from "@/lib/workspace/organization";

export function CreateOrganization() {
  const { t } = useI18n();
  const create = useCreateOrganization();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: { name: "" },
  });

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>
          <h1>{t("organization.newTitle")}</h1>
        </CardTitle>
        <CardDescription>{t("organization.newBody")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={handleSubmit(({ name }) => create.mutate(name))}
        >
          <FormField
            id="organization-name"
            label="organization.name"
            autoComplete="organization"
            error={errors.name}
            {...register("name")}
          />
          {create.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(create.error, t)}
            </p>
          )}
          <Button type="submit" disabled={create.isPending || create.isSuccess}>
            {t("organization.create")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
