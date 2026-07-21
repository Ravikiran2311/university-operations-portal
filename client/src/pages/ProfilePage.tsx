import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { changePasswordSchema } from "@shared/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { apiSend, ApiError } from "@/lib/api";

type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  operations_admin: "Operations Admin",
  program_manager: "Program Manager",
  viewer: "Viewer",
};

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  async function onSubmit(values: ChangePasswordInput) {
    setIsSubmitting(true);
    try {
      await apiSend("POST", "/auth/change-password", values);
      toast({ title: "Password updated" });
      reset();
    } catch (err) {
      toast({
        title: "Couldn't change password",
        description: err instanceof ApiError ? err.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex max-w-lg flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Profile</h1>
        <p className="text-sm text-slate-500">Your account details and security settings.</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <div>
            <p className="text-xs font-medium text-slate-400">Name</p>
            <p className="text-sm text-slate-800">{user?.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">Email</p>
            <p className="text-sm text-slate-800">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">Role</p>
            <Badge>{user ? ROLE_LABELS[user.role] : ""}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Change Password</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Current Password</Label>
              <Input type="password" {...register("currentPassword")} />
              {errors.currentPassword && <p className="text-xs text-red-600">{errors.currentPassword.message}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>New Password</Label>
              <Input type="password" {...register("newPassword")} />
              {errors.newPassword && <p className="text-xs text-red-600">{errors.newPassword.message}</p>}
            </div>
            <Button type="submit" className="w-fit" disabled={isSubmitting}>
              {isSubmitting ? "Updating…" : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
